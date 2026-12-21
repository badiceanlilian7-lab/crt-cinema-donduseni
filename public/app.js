// API Base URL - Dynamic based on current location
const API_URL = window.location.origin + '/api';

// State
let currentMovie = null;
let authToken = localStorage.getItem('authToken');
let html5QrCode = null;
let isScanning = false;

// DOM Elements
const sections = {
    movies: document.getElementById('moviesSection'),
    booking: document.getElementById('bookingSection'),
    qr: document.getElementById('qrSection'),
    adminLogin: document.getElementById('adminLoginSection'),
    adminDashboard: document.getElementById('adminDashboardSection')
};

// Navigation
document.getElementById('adminBtn').addEventListener('click', () => {
    if (authToken) {
        showSection('adminDashboard');
        loadAdminData();
    } else {
        showSection('adminLogin');
    }
});

document.getElementById('backBtn').addEventListener('click', () => {
    showSection('movies');
});

document.getElementById('newBookingBtn').addEventListener('click', () => {
    showSection('movies');
});

document.getElementById('cancelLoginBtn').addEventListener('click', () => {
    showSection('movies');
});

document.getElementById('logoutBtn').addEventListener('click', () => {
    localStorage.removeItem('authToken');
    authToken = null;
    showSection('movies');
});

// Show section
function showSection(sectionName) {
    Object.values(sections).forEach(section => section.classList.add('hidden'));
    sections[sectionName].classList.remove('hidden');
}

// Load movies
async function loadMovies() {
    try {
        const response = await fetch(`${API_URL}/movies`);
        const movies = await response.json();
        displayMovies(movies);
    } catch (error) {
        console.error('Error loading movies:', error);
    }
}

// Display movies
function displayMovies(movies) {
    const grid = document.getElementById('moviesGrid');
    grid.innerHTML = movies.map(movie => `
        <div class="movie-card" onclick="showBooking(${movie.id})">
            ${movie.poster ? `<img src="${movie.poster}" alt="${movie.title}" class="movie-poster">` : '<div class="movie-poster" style="background: #333; display: flex; align-items: center; justify-content: center;">🎬</div>'}
            <div class="movie-info">
                <h3 class="movie-title">${movie.title}</h3>
                <p class="movie-description">${movie.description}</p>
                <div class="movie-meta">
                    <span class="movie-seats">🪑 ${movie.available_seats} locuri</span>
                    <span class="movie-age">${movie.min_age}+ ani</span>
                </div>
            </div>
        </div>
    `).join('');
}

// Show booking section
async function showBooking(movieId) {
    try {
        const response = await fetch(`${API_URL}/movies/${movieId}`);
        const movie = await response.json();
        currentMovie = movie;
        
        document.getElementById('movieId').value = movie.id;
        document.getElementById('movieDetails').innerHTML = `
            <div class="movie-card" style="cursor: default; max-width: 500px; margin: 0 auto;">
                ${movie.poster ? `<img src="${movie.poster}" alt="${movie.title}" class="movie-poster">` : '<div class="movie-poster" style="background: #333; display: flex; align-items: center; justify-content: center;">🎬</div>'}
                <div class="movie-info">
                    <h3 class="movie-title">${movie.title}</h3>
                    <p class="movie-description">${movie.description}</p>
                    <div class="movie-meta">
                        <span class="movie-seats">🪑 ${movie.available_seats} locuri disponibile</span>
                        <span class="movie-age">${movie.min_age}+ ani</span>
                    </div>
                </div>
            </div>
        `;
        
        showSection('booking');
    } catch (error) {
        console.error('Error loading movie:', error);
    }
}

// Booking form
document.getElementById('bookingForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const bookingData = {
        movie_id: parseInt(document.getElementById('movieId').value),
        first_name: document.getElementById('firstName').value,
        last_name: document.getElementById('lastName').value,
        age: parseInt(document.getElementById('age').value),
        email: document.getElementById('email').value
    };
    
    try {
        const response = await fetch(`${API_URL}/bookings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bookingData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            document.getElementById('qrCode').innerHTML = `<img src="${result.qrCode}" alt="QR Code">`;
            document.getElementById('bookingMessage').innerHTML = `
                <p>Bilet rezervat cu succes!</p>
                <p>Cod rezervare: <strong>${result.bookingId}</strong></p>
                <p style="font-size: 0.9rem; color: #ccc;">Acest cod QR este valid o singură dată.</p>
            `;
            showSection('qr');
            document.getElementById('bookingForm').reset();
        } else {
            alert(result.error || 'Eroare la rezervare');
        }
    } catch (error) {
        console.error('Error booking:', error);
        alert('Eroare la rezervare');
    }
});

// Admin login
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const loginData = {
        username: document.getElementById('username').value,
        password: document.getElementById('password').value
    };
    
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(loginData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            authToken = result.token;
            localStorage.setItem('authToken', authToken);
            showSection('adminDashboard');
            loadAdminData();
            document.getElementById('loginForm').reset();
        } else {
            alert('Utilizator sau parolă incorectă');
        }
    } catch (error) {
        console.error('Error logging in:', error);
        alert('Eroare la login');
    }
});

// Admin tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        btn.classList.add('active');
        document.getElementById(`${btn.dataset.tab}Tab`).classList.add('active');
    });
});

// Load admin data
async function loadAdminData() {
    loadAdminMovies();
    loadBookings();
}

// Load admin movies
async function loadAdminMovies() {
    try {
        const response = await fetch(`${API_URL}/movies`);
        const movies = await response.json();
        
        const grid = document.getElementById('adminMoviesGrid');
        grid.innerHTML = movies.map(movie => `
            <div class="movie-card">
                ${movie.poster ? `<img src="${movie.poster}" alt="${movie.title}" class="movie-poster">` : '<div class="movie-poster" style="background: #333; display: flex; align-items: center; justify-content: center;">🎬</div>'}
                <div class="movie-info">
                    <h3 class="movie-title">${movie.title}</h3>
                    <p class="movie-description">${movie.description}</p>
                    <div class="movie-meta">
                        <span class="movie-seats">🪑 ${movie.available_seats} locuri</span>
                        <span class="movie-age">${movie.min_age}+ ani</span>
                    </div>
                    <div class="movie-actions">
                        <button class="btn btn-edit" onclick="editMovie(${movie.id})">Editare</button>
                        <button class="btn btn-delete" onclick="deleteMovie(${movie.id})">Șterge</button>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading admin movies:', error);
    }
}

// Load bookings
async function loadBookings() {
    try {
        const response = await fetch(`${API_URL}/bookings`);
        const bookings = await response.json();
        
        const list = document.getElementById('bookingsList');
        list.innerHTML = bookings.map(booking => `
            <div class="booking-item">
                <div class="booking-info">
                    <h4>${booking.movie_title}</h4>
                    <p>${booking.first_name} ${booking.last_name}</p>
                    <p>Email: ${booking.email}</p>
                    <p>Vârsta: ${booking.age}</p>
                    <p>Cod: ${booking.qr_code}</p>
                </div>
                <span class="booking-status ${booking.scanned ? 'scanned' : 'not-scanned'}">
                    ${booking.scanned ? 'Scanat' : 'Nescanat'}
                </span>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading bookings:', error);
    }
}

// Add movie modal
document.getElementById('addMovieBtn').addEventListener('click', () => {
    document.getElementById('modalTitle').textContent = 'Adaugă Film';
    document.getElementById('editMovieId').value = '';
    document.getElementById('movieForm').reset();
    document.getElementById('movieModal').classList.remove('hidden');
});

document.getElementById('cancelMovieBtn').addEventListener('click', () => {
    document.getElementById('movieModal').classList.add('hidden');
});

// Movie form
document.getElementById('movieForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('title', document.getElementById('movieTitle').value);
    formData.append('description', document.getElementById('movieDescription').value);
    formData.append('available_seats', document.getElementById('movieSeats').value);
    formData.append('min_age', document.getElementById('movieMinAge').value);
    
    const posterInput = document.getElementById('moviePoster');
    if (posterInput.files[0]) {
        formData.append('poster', posterInput.files[0]);
    }
    
    const editId = document.getElementById('editMovieId').value;
    const url = editId ? `${API_URL}/movies/${editId}` : `${API_URL}/movies`;
    const method = editId ? 'PUT' : 'POST';
    
    try {
        const response = await fetch(url, {
            method: method,
            body: formData
        });
        
        if (response.ok) {
            document.getElementById('movieModal').classList.add('hidden');
            loadAdminMovies();
            loadMovies();
            document.getElementById('movieForm').reset();
        } else {
            alert('Eroare la salvare');
        }
    } catch (error) {
        console.error('Error saving movie:', error);
        alert('Eroare la salvare');
    }
});

// Edit movie
async function editMovie(movieId) {
    try {
        const response = await fetch(`${API_URL}/movies/${movieId}`);
        const movie = await response.json();
        
        document.getElementById('modalTitle').textContent = 'Editare Film';
        document.getElementById('editMovieId').value = movie.id;
        document.getElementById('movieTitle').value = movie.title;
        document.getElementById('movieDescription').value = movie.description;
        document.getElementById('movieSeats').value = movie.available_seats;
        document.getElementById('movieMinAge').value = movie.min_age;
        
        document.getElementById('movieModal').classList.remove('hidden');
    } catch (error) {
        console.error('Error loading movie:', error);
    }
}

// Delete movie
async function deleteMovie(movieId) {
    if (!confirm('Ești sigur că vrei să ștergi acest film?')) return;
    
    try {
        const response = await fetch(`${API_URL}/movies/${movieId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadAdminMovies();
            loadMovies();
        } else {
            alert('Eroare la ștergere');
        }
    } catch (error) {
        console.error('Error deleting movie:', error);
        alert('Eroare la ștergere');
    }
}

// Scanner mode toggle
document.getElementById('cameraScanBtn').addEventListener('click', () => {
    document.getElementById('cameraScanBtn').classList.add('active');
    document.getElementById('cameraScanBtn').classList.remove('btn-secondary');
    document.getElementById('cameraScanBtn').classList.add('btn-primary');
    document.getElementById('manualScanBtn').classList.remove('active');
    document.getElementById('manualScanBtn').classList.remove('btn-primary');
    document.getElementById('manualScanBtn').classList.add('btn-secondary');
    
    document.getElementById('cameraScanner').classList.remove('hidden');
    document.getElementById('manualScanner').classList.add('hidden');
    
    startCameraScanner();
});

document.getElementById('manualScanBtn').addEventListener('click', () => {
    document.getElementById('manualScanBtn').classList.add('active');
    document.getElementById('manualScanBtn').classList.remove('btn-secondary');
    document.getElementById('manualScanBtn').classList.add('btn-primary');
    document.getElementById('cameraScanBtn').classList.remove('active');
    document.getElementById('cameraScanBtn').classList.remove('btn-primary');
    document.getElementById('cameraScanBtn').classList.add('btn-secondary');
    
    document.getElementById('manualScanner').classList.remove('hidden');
    document.getElementById('cameraScanner').classList.add('hidden');
    
    stopCameraScanner();
});

document.getElementById('stopCameraBtn').addEventListener('click', stopCameraScanner);

// Camera scanner functions
async function startCameraScanner() {
    if (isScanning) return;
    
    try {
        html5QrCode = new Html5Qrcode("reader");
        await html5QrCode.start(
            { facingMode: "environment" },
            {
                fps: 10,
                qrbox: { width: 250, height: 250 }
            },
            onScanSuccess,
            onScanFailure
        );
        isScanning = true;
    } catch (error) {
        console.error('Error starting camera:', error);
        document.getElementById('scanResult').className = 'error';
        document.getElementById('scanResult').innerHTML = '<p>❌ Eroare la pornirea camerei</p>';
    }
}

function stopCameraScanner() {
    if (html5QrCode && isScanning) {
        html5QrCode.stop().then(() => {
            isScanning = false;
        }).catch(err => {
            console.error('Error stopping camera:', err);
        });
    }
}

function onScanSuccess(decodedText, decodedResult) {
    // Stop scanning temporarily
    if (html5QrCode && isScanning) {
        html5QrCode.pause();
    }
    
    // Process the scanned QR code
    processScanResult(decodedText);
}

function onScanFailure(error) {
    // Scan failure is normal during scanning, ignore
}

async function processScanResult(bookingId) {
    try {
        const response = await fetch(`${API_URL}/scan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bookingId })
        });
        
        const result = await response.json();
        const resultDiv = document.getElementById('scanResult');
        
        if (response.ok) {
            resultDiv.className = 'success';
            resultDiv.innerHTML = `
                <h4>✅ Bilet validat cu succes!</h4>
                <p>${result.booking.first_name} ${result.booking.last_name}</p>
                <p>Film: ${result.booking.movie_title}</p>
            `;
            loadBookings();
            
            // Resume scanning after 2 seconds
            setTimeout(() => {
                if (html5QrCode && isScanning) {
                    html5QrCode.resume();
                }
            }, 2000);
        } else {
            resultDiv.className = 'error';
            resultDiv.innerHTML = `<p>❌ ${result.error}</p>`;
            
            // Resume scanning after 2 seconds
            setTimeout(() => {
                if (html5QrCode && isScanning) {
                    html5QrCode.resume();
                }
            }, 2000);
        }
    } catch (error) {
        console.error('Error scanning:', error);
        document.getElementById('scanResult').className = 'error';
        document.getElementById('scanResult').innerHTML = '<p>❌ Eroare la scanare</p>';
        
        // Resume scanning after 2 seconds
        setTimeout(() => {
            if (html5QrCode && isScanning) {
                html5QrCode.resume();
            }
        }, 2000);
    }
}

// Manual scan ticket
document.getElementById('scanBtn').addEventListener('click', async () => {
    const bookingId = document.getElementById('scanInput').value.trim();
    
    if (!bookingId) {
        alert('Introdu codul QR');
        return;
    }
    
    await processScanResult(bookingId);
    document.getElementById('scanInput').value = '';
});

// Initialize
loadMovies();
