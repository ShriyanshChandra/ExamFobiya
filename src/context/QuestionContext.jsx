import React, { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';
import { db } from '../firebase';
import { collection, collectionGroup, onSnapshot, addDoc, deleteDoc, doc, updateDoc, writeBatch, setDoc, getDocs } from 'firebase/firestore';
import { useAuth } from './AuthContext';
import { notifyIndexNow } from '../services/IndexNowService';
import {
    extractSolvedPyqYears,
    formatSolvedPyqYears,
    normalizeUniversityName
} from '../utils/solvedPyqUtils';

const QuestionContext = createContext();

export const QuestionProvider = ({ children }) => {
    const { user, loading: authLoading } = useAuth();
    const [questions, setQuestions] = useState([]);
    const [universities, setUniversities] = useState([]);
    const [questionPdfs, setQuestionPdfs] = useState([]);
    const [solvedPyqs, setSolvedPyqs] = useState([]);
    const [solvedPyqsLoading, setSolvedPyqsLoading] = useState(true);

    const getSolvedPyqsCollection = () => collection(db, 'courses', 'solved_pyqs', 'items');

    const [pdfsRequested, setPdfsRequested] = useState(false);
    const [pdfsLoaded, setPdfsLoaded] = useState(false);
    const [questionsRequested, setQuestionsRequested] = useState(false);
    const [universitiesRequested, setUniversitiesRequested] = useState(false);

    const ensureQuestionPdfsLoaded = useCallback(() => {
        setPdfsRequested(true);
    }, []);

    const ensureQuestionsLoaded = useCallback(() => {
        setQuestionsRequested(true);
    }, []);

    const ensureUniversitiesLoaded = useCallback(() => {
        setUniversitiesRequested(true);
    }, []);

    // Lazy subscription: only subscribe to questionPdfs when a page that displays them mounts
    useEffect(() => {
        if (!pdfsRequested) return undefined;

        const unsubscribePdfs = onSnapshot(collectionGroup(db, 'questionPdfs'), (snapshot) => {
            const data = snapshot.docs.map(d => ({
                id: d.id,
                docPath: d.ref.path,
                ...d.data()
            }));
            setQuestionPdfs(data);
            setPdfsLoaded(true);
        }, (error) => {
            console.error('Error fetching question PDFs:', error);
            setPdfsLoaded(true);
        });

        return () => unsubscribePdfs();
    }, [pdfsRequested]);

    // Lazy subscription for nested questions (only if explicitly requested)
    useEffect(() => {
        if (!questionsRequested) return undefined;

        const unsubscribeQuestions = onSnapshot(collectionGroup(db, 'questions'), (snapshot) => {
            const data = snapshot.docs.map(d => ({
                id: d.id,
                ...d.data(),
                parentPath: d.ref.parent.path
            }));
            if (data.length > 0) {
                setQuestions(data);
            }
        }, (error) => {
            console.error("Error fetching questions:", error);
        });

        return () => unsubscribeQuestions();
    }, [questionsRequested]);

    // Lazy subscription for universities (only if explicitly requested)
    useEffect(() => {
        if (!universitiesRequested) return undefined;

        const unsubscribeUniversities = onSnapshot(collection(db, 'universities'), (snapshot) => {
            const data = snapshot.docs.map(d => ({
                id: d.id,
                ...d.data()
            }));
            setUniversities(data);
        }, (error) => {
            console.error("Error fetching universities:", error);
        });

        return () => unsubscribeUniversities();
    }, [universitiesRequested]);

    const loading = pdfsRequested && !pdfsLoaded;

    // 4. Fetch ALL Solved PYQs under courses/solved_pyqs/items only for authenticated users
    useEffect(() => {
        if (authLoading) {
            setSolvedPyqsLoading(true);
            return undefined;
        }

        if (!user) {
            setSolvedPyqs([]);
            setSolvedPyqsLoading(false);
            return undefined;
        }

        setSolvedPyqsLoading(true);
        const unsubscribeSolvedPyqs = onSnapshot(getSolvedPyqsCollection(), (snapshot) => {
            const data = snapshot.docs
                .map(d => ({
                    id: d.id,
                    ...d.data()
                }))
                .sort((a, b) => {
                    const timeA = Date.parse(a.createdAt || a.updatedAt || '') || 0;
                    const timeB = Date.parse(b.createdAt || b.updatedAt || '') || 0;
                    return timeB - timeA;
                });
            setSolvedPyqs(data);
            setSolvedPyqsLoading(false);
        }, (error) => {
            console.error('Error fetching solved PYQs:', error);
            setSolvedPyqsLoading(false);
        });

        return () => unsubscribeSolvedPyqs();
    }, [user?.uid, authLoading]);

    // Helper to add question to nested path
    // Path: courses/{course}/subjects/{subject}/questions
    const addQuestion = async (newQuestion) => {
        const { course, subject } = newQuestion;
        if (!course || !subject) throw new Error("Course and Subject required for nested storage");

        try {
            // Reference to the specific subject's question subcollection
            const questionsRef = collection(db, 'courses', course, 'subjects', subject, 'questions');
            await addDoc(questionsRef, newQuestion);
            notifyIndexNow(['/questions']);
        } catch (error) {
            console.error("Error adding question:", error);
            throw error;
        }
    };

    // Helper for updating question (needs knowledge of its path or ID if unique enough)
    // collectionGroup IDs are unique, but to update we need full path if we use updateDoc with a specific reference.
    // Fortunately, if we have the question object from our state, we can easily find it?
    // Actually, `updateDoc` needs a `DocumentReference`.
    // If we only have ID, we can't easily find the parent without searching or storing the path.
    // Solution: We stored `parentPath` in the state above.
    const updateQuestion = async (id, updates, parentPath) => {
        try {
            if (!parentPath) {
                // Fallback: try to find it (expensive) or assume flat? 
                // For now, let's assume valid parentPath passed from UI
                console.error("Update requires parentPath for nested docs");
                return;
            }
            // Construct full path: parentPath + "/" + id
            const docRef = doc(db, parentPath, id);
            // OR if parentPath is like "courses/BCA/subjects/Maths/questions"
            await updateDoc(docRef, updates);
        } catch (error) {
            console.error("Error updating question:", error);
        }
    };

    const deleteQuestion = async (id, parentPath) => {
        try {
            if (!parentPath) {
                console.error("Delete requires parentPath for nested docs");
                return;
            }
            const docRef = doc(db, parentPath, id);
            await deleteDoc(docRef);
        } catch (error) {
            console.error("Error deleting question:", error);
        }
    };

    // Subject Management (Nested)
    // Add Subject: courses/{course}/subjects/{name}
    const addSubject = async (subjectData) => {
        // subjectData: { name: string, course: string }
        const { name, course } = subjectData;
        try {
            // Use 'name' as ID for easier uniqueness check or random ID?
            // User wants "Subjects" collection.
            // Let's use the name as ID to enforce uniqueness within the course easily
            const subjectDocRef = doc(db, 'courses', course, 'subjects', name);
            // We can store metadata if needed, or just an empty doc if it's just a container
            await setDoc(subjectDocRef, { name, course });
        } catch (error) {
            console.error("Error adding subject:", error);
            throw error;
        }
    };

    // Cascading Delete Subject
    const deleteSubject = async (course, subjectName) => {
        try {
            // 1. Get all questions in this subject
            const questionsRef = collection(db, 'courses', course, 'subjects', subjectName, 'questions');
            const snapshot = await getDocs(questionsRef);

            // 2. Delete all questions (Batching is best for < 500)
            const batch = writeBatch(db);
            snapshot.docs.forEach((doc) => {
                batch.delete(doc.ref);
            });

            // 3. Delete the subject document itself
            const subjectDocRef = doc(db, 'courses', course, 'subjects', subjectName);
            batch.delete(subjectDocRef);

            await batch.commit();
        } catch (error) {
            console.error("Error deleting subject:", error);
            throw error;
        }
    };

    const addUniversity = async (universityData) => {
        try {
            await addDoc(collection(db, 'universities'), universityData);
        } catch (error) {
            console.error("Error adding university:", error);
            throw error;
        }
    };

    const deleteUniversity = async (id) => {
        try {
            await deleteDoc(doc(db, 'universities', id));
        } catch (error) {
            console.error("Error deleting university:", error);
            throw error;
        }
    };

    // Update an existing questionPdf document
    const updateQuestionPdf = async (docPath, updates) => {
        try {
            const ref = doc(db, docPath);
            await updateDoc(ref, updates);
        } catch (error) {
            console.error('Error updating question PDF:', error);
            throw error;
        }
    };

    // Delete a questionPdf document
    const deleteQuestionPdf = async (docPath) => {
        try {
            const ref = doc(db, docPath);
            await deleteDoc(ref);
        } catch (error) {
            console.error('Error deleting question PDF:', error);
            throw error;
        }
    };

    // Save uploaded PDF links for a subject
    // Path: courses/{course}/subjects/{subject}/questionPdfs
    const addQuestionPdfs = async (course, subject, pdfLinks) => {
        try {
            const pdfsRef = collection(db, 'courses', course, 'subjects', subject, 'questionPdfs');
            const batch = writeBatch(db);
            pdfLinks.forEach(({ label, url, month, year }) => {
                const docRef = doc(pdfsRef);
                batch.set(docRef, {
                    url: url.trim(),
                    label: (label || '').trim(),
                    month: month || '',
                    year: year || '',
                    course,
                    subject,
                    uploadedAt: new Date().toISOString()
                });
            });
            await batch.commit();
            notifyIndexNow(['/questions']);
        } catch (error) {
            console.error('Error saving question PDFs:', error);
            throw error;
        }
    };

    // Solved PYQs CRUD (Path: courses/solved_pyqs/items)
    const sanitizeSolvedPyqFields = (pyqData) => {
        const years = extractSolvedPyqYears(pyqData);
        return {
            question: String(pyqData?.question || '').trim(),
            solution: String(pyqData?.solution || '').trim(),
            years,
            year: formatSolvedPyqYears(years),
            subject: String(pyqData?.subject || '').trim().replace(/\s+/g, ' '),
            university: normalizeUniversityName(pyqData?.university),
            course: String(pyqData?.course || '').trim()
        };
    };

    const addSolvedPyq = async (pyqData) => {
        try {
            const fields = sanitizeSolvedPyqFields(pyqData);
            if (!fields.question || !fields.solution || !fields.subject || !fields.course) {
                throw new Error('Question, Answer, Subject, and Course are required.');
            }
            const now = new Date().toISOString();
            const docRef = await addDoc(getSolvedPyqsCollection(), {
                ...fields,
                createdAt: now,
                updatedAt: now
            });
            notifyIndexNow(['/solved-pyqs']);
            return docRef.id;
        } catch (error) {
            console.error('Error adding solved PYQ:', error);
            throw error;
        }
    };

    const updateSolvedPyq = async (id, pyqData) => {
        try {
            if (!id) throw new Error('Solved PYQ ID is required.');
            const fields = sanitizeSolvedPyqFields(pyqData);
            if (!fields.question || !fields.solution || !fields.subject || !fields.course) {
                throw new Error('Question, Answer, Subject, and Course are required.');
            }
            await updateDoc(doc(db, 'courses', 'solved_pyqs', 'items', id), {
                ...fields,
                updatedAt: new Date().toISOString()
            });
            notifyIndexNow(['/solved-pyqs']);
        } catch (error) {
            console.error('Error updating solved PYQ:', error);
            throw error;
        }
    };

    const deleteSolvedPyq = async (id) => {
        try {
            if (!id) throw new Error('Solved PYQ ID is required.');
            await deleteDoc(doc(db, 'courses', 'solved_pyqs', 'items', id));
            notifyIndexNow(['/solved-pyqs']);
        } catch (error) {
            console.error('Error deleting solved PYQ:', error);
            throw error;
        }
    };

    // Helper to get subjects (snapshot listener for specific course dropdown?)
    // Or just a one-time fetch helper
    // Helper to get subjects
    const getSubjects = (course) => {
        return collection(db, 'courses', course, 'subjects');
    }

    const value = useMemo(() => ({
        questions,
        questionPdfs,
        solvedPyqs,
        solvedPyqsLoading,
        addSolvedPyq,
        updateSolvedPyq,
        deleteSolvedPyq,
        updateQuestionPdf,
        deleteQuestionPdf,
        universities,
        addQuestion,
        updateQuestion,
        deleteQuestion,
        addSubject,
        deleteSubject,
        addUniversity,
        deleteUniversity,
        addQuestionPdfs,
        loading,
        pdfsLoaded,
        ensureQuestionPdfsLoaded,
        ensureQuestionsLoaded,
        ensureUniversitiesLoaded,
        getSubjects
    }), [
        questions,
        questionPdfs,
        solvedPyqs,
        solvedPyqsLoading,
        universities,
        loading,
        pdfsLoaded,
        ensureQuestionPdfsLoaded,
        ensureQuestionsLoaded,
        ensureUniversitiesLoaded
    ]);

    return (
        <QuestionContext.Provider value={value}>
            {children}
        </QuestionContext.Provider>
    );
};

export const useQuestions = ({ subscribePdfs = false } = {}) => {
    const ctx = useContext(QuestionContext);
    const ensurePdfs = ctx?.ensureQuestionPdfsLoaded;

    useEffect(() => {
        if (subscribePdfs && ensurePdfs) {
            ensurePdfs();
        }
    }, [subscribePdfs, ensurePdfs]);

    if (!ctx) return ctx;
    if (subscribePdfs && !ctx.pdfsLoaded) {
        return { ...ctx, loading: true };
    }
    return ctx;
};
