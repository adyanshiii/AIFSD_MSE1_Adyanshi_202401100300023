require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// Middleware [cite: 16]
app.use(express.json());
app.use(cors());

// 1. Database Connection [cite: 16]
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch(err => console.error('❌ DB Connection Error:', err));

// 2. Book Schema & Model 
const bookSchema = new mongoose.Schema({
    bookId: { type: String, unique: true, default: () => `BK-${Date.now()}` },
    title: { type: String, required: true }, // 
    author: { type: String, required: true }, // 
    isbn: { type: String, required: true, unique: true }, // 
    genre: { type: String, required: true }, // 
    publisher: { type: String, required: true }, // 
    publicationYear: { type: Number },
    totalCopies: { type: Number, required: true, min: [0, 'Must be positive'] }, // 
    availableCopies: { type: Number, default: 0 },
    shelfLocation: { type: String },
    bookType: { type: String, enum: ['Reference', 'Circulating'], required: true },
    status: { type: String, default: 'Available', enum: ['Available', 'Checked Out'] } // 
}, { timestamps: true });

const Book = mongoose.model('Book', bookSchema);

// 3. API Routes [cite: 18, 33]

// SEARCH: GET /books/search?title=xyz [cite: 13, 18]
app.get('/books/search', async (req, res) => {
    try {
        const { title, author } = req.query;
        let query = {};
        if (title) query.title = { $regex: title, $options: 'i' };
        if (author) query.author = { $regex: author, $options: 'i' };

        const results = await Book.find(query);
        res.status(200).json(results); // [cite: 21]
    } catch (error) {
        res.status(500).json({ error: error.message }); // [cite: 29]
    }
});

// CREATE: POST /books [cite: 9, 18]
app.post('/books', async (req, res) => {
    try {
        const newBook = new Book(req.body);
        const savedBook = await newBook.save();
        res.status(201).json(savedBook); // [cite: 23]
    } catch (error) {
        res.status(400).json({ error: error.message }); // [cite: 25]
    }
});

// GET ALL: GET /books [cite: 10, 18]
app.get('/books', async (req, res) => {
    try {
        const books = await Book.find();
        res.status(200).json(books);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET BY ID: GET /books/:id 
app.get('/books/:id', async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);
        if (!book) return res.status(404).json({ message: "Book not found" }); // [cite: 27]
        res.status(200).json(book);
    } catch (error) {
        res.status(400).json({ error: "Invalid ID format" });
    }
});

// UPDATE: PUT /books/:id [cite: 11, 18]
app.put('/books/:id', async (req, res) => {
    try {
        const updatedBook = await Book.findByIdAndUpdate(
            req.params.id, 
            req.body, 
            { new: true, runValidators: true }
        );
        if (!updatedBook) return res.status(404).json({ message: "Book not found" });
        res.status(200).json(updatedBook);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// DELETE: DELETE /books/:id [cite: 12, 18]
app.delete('/books/:id', async (req, res) => {
    try {
        const deletedBook = await Book.findByIdAndDelete(req.params.id);
        if (!deletedBook) return res.status(404).json({ message: "Book not found" });
        res.status(200).json({ message: "Book deleted successfully" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// 4. Global Error Handling Middleware [cite: 31]
app.use((err, req, res, next) => {
    res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Library System running on port ${PORT}`));