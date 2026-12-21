require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const QRCode = require('qrcode');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// PostgreSQL connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/cinema',
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

// Initialize database tables
async function initializeDatabase() {
  try {
    // Create users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL
      )
    `);

    // Create admin user
    const adminPassword = bcrypt.hashSync('292009', 10);
    await pool.query(
      'INSERT INTO users (username, password) VALUES ($1, $2) ON CONFLICT (username) DO NOTHING',
      ['Lilian', adminPassword]
    );

    // Create movies table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS movies (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        poster TEXT,
        available_seats INTEGER NOT NULL,
        min_age INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create bookings table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        movie_id INTEGER NOT NULL,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        age INTEGER NOT NULL,
        email TEXT NOT NULL,
        qr_code TEXT NOT NULL,
        scanned BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (movie_id) REFERENCES movies(id)
      )
    `);

    console.log('Database initialized successfully');
  } catch (err) {
    console.error('Error initializing database:', err);
  }
}

initializeDatabase();

// API Routes

// Get all movies
app.get('/api/movies', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM movies ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single movie
app.get('/api/movies/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM movies WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Movie not found' });
    } else {
      res.json(result.rows[0]);
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add movie (admin only)
app.post('/api/movies', upload.single('poster'), async (req, res) => {
  const { title, description, available_seats, min_age } = req.body;
  const poster = req.file ? `/uploads/${req.file.filename}` : null;

  try {
    const result = await pool.query(
      'INSERT INTO movies (title, description, poster, available_seats, min_age) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [title, description, poster, available_seats, min_age]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update movie
app.put('/api/movies/:id', upload.single('poster'), async (req, res) => {
  const { title, description, available_seats, min_age } = req.body;
  const poster = req.file ? `/uploads/${req.file.filename}` : req.body.poster;

  try {
    await pool.query(
      'UPDATE movies SET title = $1, description = $2, poster = $3, available_seats = $4, min_age = $5 WHERE id = $6',
      [title, description, poster, available_seats, min_age, req.params.id]
    );
    res.json({ message: 'Movie updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete movie
app.delete('/api/movies/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM movies WHERE id = $1', [req.params.id]);
    res.json({ message: 'Movie deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Book ticket
app.post('/api/bookings', async (req, res) => {
  const { movie_id, first_name, last_name, age, email } = req.body;

  try {
    // Get movie details
    const movieResult = await pool.query('SELECT * FROM movies WHERE id = $1', [movie_id]);
    const movie = movieResult.rows[0];

    if (!movie) {
      return res.status(404).json({ error: 'Movie not found' });
    }
    if (movie.available_seats <= 0) {
      return res.status(400).json({ error: 'No available seats' });
    }
    if (age < movie.min_age) {
      return res.status(400).json({ error: `You must be at least ${movie.min_age} years old to watch this movie` });
    }

    // Generate unique QR code
    const bookingId = Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    const qrData = JSON.stringify({ bookingId, movie_id, email });
    const qrCode = await QRCode.toDataURL(qrData);

    // Create booking
    const bookingResult = await pool.query(
      'INSERT INTO bookings (movie_id, first_name, last_name, age, email, qr_code) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [movie_id, first_name, last_name, age, email, bookingId]
    );

    // Update available seats
    await pool.query('UPDATE movies SET available_seats = available_seats - 1 WHERE id = $1', [movie_id]);

    res.json({
      id: bookingResult.rows[0].id,
      bookingId,
      qrCode,
      message: 'Booking successful'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all bookings (admin)
app.get('/api/bookings', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT b.*, m.title as movie_title 
      FROM bookings b 
      JOIN movies m ON b.movie_id = m.id 
      ORDER BY b.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Scan QR code
app.post('/api/scan', async (req, res) => {
  const { bookingId } = req.body;

  try {
    const bookingResult = await pool.query('SELECT * FROM bookings WHERE qr_code = $1', [bookingId]);
    const booking = bookingResult.rows[0];

    if (!booking) {
      return res.status(404).json({ error: 'Invalid ticket' });
    }
    if (booking.scanned) {
      return res.status(400).json({ error: 'Ticket already scanned' });
    }

    // Mark as scanned and get movie title
    await pool.query('UPDATE bookings SET scanned = TRUE WHERE id = $1', [booking.id]);
    const movieResult = await pool.query('SELECT title FROM movies WHERE id = $1', [booking.movie_id]);
    booking.movie_title = movieResult.rows[0].title;

    res.json({ message: 'Ticket scanned successfully', booking });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin login
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    const user = result.rows[0];

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET || 'your-secret-key', { expiresIn: '24h' });
    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Reset admin user (for debugging)
app.post('/api/reset-admin', async (req, res) => {
  try {
    const adminPassword = bcrypt.hashSync('292009', 10);
    await pool.query('DELETE FROM users WHERE username = $1', ['Lilian']);
    await pool.query('INSERT INTO users (username, password) VALUES ($1, $2)', ['Lilian', adminPassword]);
    res.json({ message: 'Admin user reset successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
