import React, { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { notifyIndexNow } from '../services/IndexNowService';

const BookContext = createContext();

export const BookProvider = ({ children }) => {
    const [books, setBooks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Fetch Books from Firestore
    useEffect(() => {
        const unsubscribe = onSnapshot(collection(db, 'books'), (snapshot) => {
            const booksData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setBooks(booksData);
            setError(null);
            setLoading(false);
        }, (err) => {
            console.error("Error fetching books:", err);
            setError(err);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const addBook = useCallback(async (newBook) => {
        try {
            await addDoc(collection(db, 'books'), newBook);
            notifyIndexNow(['/books']);
        } catch (error) {
            console.error("Error adding book:", error);
            throw error;
        }
    }, []);

    const removeBook = useCallback(async (id) => {
        try {
            await deleteDoc(doc(db, 'books', id));
            notifyIndexNow(['/books']);
        } catch (error) {
            console.error("Error deleting book:", error);
        }
    }, []);

    const updateBook = useCallback(async (id, updates) => {
        try {
            await updateDoc(doc(db, 'books', id), updates);
            notifyIndexNow(['/books']);
        } catch (error) {
            console.error("Error updating book:", error);
            throw error;
        }
    }, []);

    const addProgrammingSolution = useCallback(async (bookId, solution) => {
        try {
            const book = books.find(b => b.id === bookId);

            // Migrate legacy single-solution field into the array so it isn't lost
            let existing = [];
            if (Array.isArray(book?.programmingSolutions) && book.programmingSolutions.length > 0) {
                existing = book.programmingSolutions;
            } else if (book?.programmingSolution && Object.keys(book.programmingSolution).length > 0) {
                existing = [{ ...book.programmingSolution, id: 'legacy' }];
            }

            const newSolution = { ...solution, id: `sol-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` };
            await updateDoc(doc(db, 'books', bookId), {
                hasProgrammingSolution: true,
                programmingSolutions: [...existing, newSolution]
            });
            notifyIndexNow(['/programming-solutions', `/programming-solutions/${bookId}`]);
            return newSolution.id;
        } catch (error) {
            console.error("Error adding programming solution:", error);
            throw error;
        }
    }, [books]);

    const updateProgrammingSolution = useCallback(async (bookId, solutionId, updates) => {
        try {
            const book = books.find(b => b.id === bookId);
            const existing = book?.programmingSolutions || [];
            const updated = existing.map(s => s.id === solutionId ? { ...s, ...updates } : s);
            await updateDoc(doc(db, 'books', bookId), { programmingSolutions: updated });
            notifyIndexNow(['/programming-solutions', `/programming-solutions/${bookId}`]);
        } catch (error) {
            console.error("Error updating programming solution:", error);
            throw error;
        }
    }, [books]);

    const deleteProgrammingSolution = useCallback(async (bookId, solutionId) => {
        try {
            const book = books.find(b => b.id === bookId);
            const existing = book?.programmingSolutions || [];
            const updated = existing.filter(s => s.id !== solutionId);
            await updateDoc(doc(db, 'books', bookId), {
                programmingSolutions: updated,
                hasProgrammingSolution: updated.length > 0
            });
            notifyIndexNow(['/programming-solutions', `/programming-solutions/${bookId}`]);
        } catch (error) {
            console.error("Error deleting programming solution:", error);
            throw error;
        }
    }, [books]);

    const getBooksBySection = useCallback((sectionName) => {
        if (!sectionName) return books;

        const altName1 = sectionName.replace('Books', 'Spotlight');
        const altName2 = sectionName.replace('Spotlight', 'Books');

        const filtered = books.filter(book => {
            if (!book.sections) return false;
            return book.sections.includes(sectionName) ||
                book.sections.includes(altName1) ||
                book.sections.includes(altName2);
        });

        const getOrder = (book) => {
            if (!book.sectionOrders) return Infinity;
            let order = book.sectionOrders[sectionName];
            if (order === undefined) order = book.sectionOrders[altName1];
            if (order === undefined) order = book.sectionOrders[altName2];
            if (order === 'Temp' || order === undefined || order === null) return Infinity;
            return Number(order);
        };

        return filtered.sort((a, b) => getOrder(a) - getOrder(b));
    }, [books]);

    const getBooksByCategory = useCallback((category) => {
        if (!category) return [];
        return books.filter(book => book.category === category);
    }, [books]);

    const value = useMemo(() => ({
        books,
        addBook,
        removeBook,
        updateBook,
        addProgrammingSolution,
        updateProgrammingSolution,
        deleteProgrammingSolution,
        getBooksBySection,
        getBooksByCategory,
        loading,
        error
    }), [books, addBook, removeBook, updateBook, addProgrammingSolution, updateProgrammingSolution, deleteProgrammingSolution, getBooksBySection, getBooksByCategory, loading, error]);

    return (
        <BookContext.Provider value={value}>
            {children}
        </BookContext.Provider>
    );
};

export const useBooks = () => useContext(BookContext);
