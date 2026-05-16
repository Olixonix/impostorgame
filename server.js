const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Nasza globalna symulacja bazy danych (dostępna online dla wszystkich)
let globalDatabase = [];
// Tymczasowa baza kodów weryfikacyjnych przypisanych do maili
let verificationCodes = {}; 

// KROK 1: Żądanie kodu weryfikacyjnego
app.post('/api/request-verify', (req, res) => {
    const { username, email } = req.body;

    // Sprawdzenie czy login lub mail jest zajęty w głównej bazie
    const userExists = globalDatabase.find(u => u.username.toLowerCase() === username.toLowerCase() || u.email.toLowerCase() === email.toLowerCase());
    if (userExists) {
        return res.status(400).json({ message: "Nazwa użytkownika lub e-mail jest już zajęty!" });
    }

    // Generowanie 4-cyfrowego kodu (np. 4821)
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    
    // Zapisujemy kod dla danego maila
    verificationCodes[email] = code;

    // TUTAJ W PRZYSZŁOŚCI: Dodasz integrację z biblioteką 'nodemailer' do prawdziwej wysyłki maili.
    // Na razie wyświetlamy kod w konsoli serwera, żebyś mógł go przetestować!
    console.log(`\n=========================================`);
    console.log(`[E-MAIL] Wysłano kod do: ${email}`);
    console.log(`[KOD WERYFIKACYJNY]: ${code}`);
    console.log(`=========================================\n`);

    res.status(200).json({ message: "Kod został wysłany." });
});

// KROK 2: Potwierdzenie kodu i właściwy zapis konta
app.post('/api/register-confirm', (req, res) => {
    const { username, email, password, code } = req.body;

    if (!verificationCodes[email] || verificationCodes[email] !== code) {
        return res.status(400).json({ message: "Podany kod weryfikacyjny jest nieprawidłowy!" });
    }

    // Kod poprawny -> usuwamy go z tymczasowych i dodajemy gracza do bazy danych
    delete verificationCodes[email];
    globalDatabase.push({ username, email, password });
    
    console.log(`[BAZA DANYCH] Nowy gracz zarejestrowany pomyślnie: ${username}`);
    res.status(201).json({ message: "Konto utworzone!" });
});

// KROK 3: Logowanie
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const user = globalDatabase.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
    
    if (user) {
        // Generujemy prosty token autoryzacji sesji
        res.status(200).json({ message: "Zalogowano", token: "token-sesji-" + username });
    } else {
        res.status(401).json({ message: "Błędna nazwa użytkownika lub hasło!" });
    }
});

// KROK 4: Usuwanie konta
app.delete('/api/delete-account', (req, res) => {
    const { username } = req.body;
    const token = req.headers['authorization'];

    // Prosta weryfikacja zabezpieczenia czy użytkownik usuwa własne konto
    if (!token || token !== "token-sesji-" + username) {
        return res.status(403).json({ message: "Brak uprawnień lub sesja wygasła." });
    }

    const initialLength = globalDatabase.length;
    // Filtrujemy bazę danych usuwając gracza
    globalDatabase = globalDatabase.filter(u => u.username.toLowerCase() !== username.toLowerCase());

    if (globalDatabase.length < initialLength) {
        console.log(`[BAZA DANYCH] Konto gracza ${username} zostało całkowicie usunięte.`);
        res.status(200).json({ message: "Konto usunięte." });
    } else {
        res.status(404).json({ message: "Nie znaleziono takiego użytkownika." });
    }
});

app.listen(3000, () => console.log('Serwer gry online działa na porcie 3000!'));