# CRT Cinema Donduseni

Sistem de rezervare bilete pentru cinema cu panou administrativ.

## Funcționalități

- **Pagina Principală**: Vizualizare filme disponibile cu detalii (titlu, descriere, locuri disponibile, vârstă minimă)
- **Sistem de Rezervare**: Rezervare bilete cu validare a vârstei minime
- **Coduri QR**: Generare cod QR unic pentru fiecare bilet (valid o singură dată)
- **Scanare QR**: Scanare coduri QR prin cameră sau manual
- **Panou Admin**: 
  - Login (Utilizator: `Lilian`, Parola: `292009`)
  - Adăugare/Editare/Ștergere filme
  - Încărcare postere filme din dispozitiv
  - Vizualizare toate rezervările
  - Scanare bilete prin cod QR (camera sau manual)

## Instalare Local

### Prerechizite
- Node.js (v14 sau mai nou)
- PostgreSQL (pentru dezvoltare locală)

1. **Clonează repository-ul**:
   ```bash
   git clone <repository-url>
   cd crt-cinema-donduseni
   ```

2. **Instalează dependențele**:
   ```bash
   npm install
   ```

3. **Configurează baza de date PostgreSQL**:
   - Creează o bază de date numită `cinema`
   - Copiază `.env.example` în `.env`
   - Actualizează `DATABASE_URL` în `.env` cu string-ul de conexiune PostgreSQL

4. **Pornește serverul**:
   ```bash
   npm start
   ```

5. **Accesează site-ul**:
   - Deschide browser-ul la `http://localhost:3000`

## Deploy pe Render (Hosting Gratuit)

### Pas 1: Creează cont pe Render
- Accesează [render.com](https://render.com)
- Creează un cont gratuit

### Pas 2: Deploy prin GitHub
1. Încarcă codul pe GitHub
2. În Render, click pe "New +"
3. Selectează "Web Service"
4. Conectează repository-ul GitHub
5. Render va detecta automat `render.yaml` și va configura:
   - PostgreSQL database
   - Node.js web service
   - Environment variables

### Pas 3: Configurare automată
Fișierul `render.yaml` configurează automat:
- **Database**: PostgreSQL cu numele `cinema-db`
- **Web Service**: Node.js pe portul 10000
- **Environment Variables**: DATABASE_URL, JWT_SECRET, PORT

### Pas 4: Accesează aplicația
După deploy, vei primi un URL de genul:
```
https://crt-cinema-donduseni.onrender.com
```

## Structura Proiectului

```
crt-cinema-donduseni/
├── server.js           # Server backend (Node.js + Express)
├── package.json        # Dependințe
├── render.yaml         # Configurare deploy Render
├── .env                # Variabile de mediu (local)
├── .env.example        # Exemplu variabile de mediu
├── .gitignore          # Fișiere ignorate de Git
├── uploads/            # Folder pentru postere (se creează automat)
└── public/
    ├── index.html      # Pagina principală
    ├── styles.css      # Stiluri (design modern gradient)
    └── app.js          # Logica frontend
```

## Utilizare

### Pentru Vizitatori
1. Navighează la URL-ul aplicației
2. Vizualizează filmele disponibile
3. Click pe un film pentru a vedea detalii
4. Completează formularul de rezervare (nume, prenume, vârstă, email)
5. Primește codul QR pentru bilet

### Pentru Admin
1. Click pe butonul "Admin" din meniu
2. Introdu credențialele:
   - Utilizator: `Lilian`
   - Parola: `292009`
3. În dashboard poți:
   - **Filme**: Adaugă, editează sau șterge filme
   - **Rezervări**: Vezi toate biletele rezervate și statusul lor
   - **Scanare**: Scanează coduri QR prin cameră sau manual

## API Endpoints

- `GET /api/movies` - Obține toate filmele
- `GET /api/movies/:id` - Obține detaliile unui film
- `POST /api/movies` - Adaugă un film nou (admin)
- `PUT /api/movies/:id` - Actualizează un film (admin)
- `DELETE /api/movies/:id` - Șterge un film (admin)
- `POST /api/bookings` - Creează o rezervare
- `GET /api/bookings` - Obține toate rezervările (admin)
- `POST /api/scan` - Scanează un cod QR (admin)
- `POST /api/login` - Autentificare admin

## Tehnologii

- **Backend**: Node.js, Express
- **Frontend**: HTML, CSS, JavaScript
- **Bază de date**: PostgreSQL (cloud) / PostgreSQL (local)
- **Hosting**: Render (gratuit)
- **Altele**: 
  - Multer (upload fișiere)
  - QRCode (generare QR)
  - html5-qrcode (scanare QR prin cameră)
  - bcrypt (hashing parolă)
  - pg (PostgreSQL client)
  - dotenv (variabile de mediu)

## Design

Site-ul folosește un design modern cu:
- Gradient purple-pink
- Glassmorphism effects
- Smooth animations
- Responsive design
- Dark theme
