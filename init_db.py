from cs50 import SQL

# Connect to the LearnSphere database
db = SQL("sqlite:///study_pilot.db")

# Enable foreign key constraints
db.execute("PRAGMA foreign_keys = ON")


# 1. Users table
db.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL COLLATE NOCASE UNIQUE,
        password_hash TEXT NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
""")


# 2. Subjects table
db.execute("""
    CREATE TABLE IF NOT EXISTS subjects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE,

        UNIQUE (user_id, name)
    )
""")


# 3. Notes table
db.execute("""
    CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        subject_id INTEGER,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE,

        FOREIGN KEY (subject_id)
            REFERENCES subjects(id)
            ON DELETE SET NULL
    )
""")


# 4. Flashcards table
db.execute("""
    CREATE TABLE IF NOT EXISTS flashcards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        subject_id INTEGER,
        front TEXT NOT NULL,
        back TEXT NOT NULL,
        review_count INTEGER NOT NULL DEFAULT 0,
        correct_count INTEGER NOT NULL DEFAULT 0,
        last_reviewed_at DATETIME,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE,

        FOREIGN KEY (subject_id)
            REFERENCES subjects(id)
            ON DELETE SET NULL,

        CHECK (review_count >= 0),
        CHECK (correct_count >= 0),
        CHECK (correct_count <= review_count)
    )
""")


# 5. Quizzes table
db.execute("""
    CREATE TABLE IF NOT EXISTS quizzes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        subject_id INTEGER,
        source_note_id INTEGER,
        title TEXT NOT NULL,
        description TEXT,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE,

        FOREIGN KEY (subject_id)
            REFERENCES subjects(id)
            ON DELETE SET NULL,

        FOREIGN KEY (source_note_id)
            REFERENCES notes(id)
            ON DELETE SET NULL
    )
""")


# 6. Questions table
db.execute("""
    CREATE TABLE IF NOT EXISTS questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        quiz_id INTEGER NOT NULL,
        question_text TEXT NOT NULL,
        option_a TEXT NOT NULL,
        option_b TEXT NOT NULL,
        option_c TEXT NOT NULL,
        option_d TEXT NOT NULL,
        correct_option TEXT NOT NULL,
        explanation TEXT,
        position INTEGER NOT NULL DEFAULT 1,

        FOREIGN KEY (quiz_id)
            REFERENCES quizzes(id)
            ON DELETE CASCADE,

        CHECK (correct_option IN ('A', 'B', 'C', 'D')),
        CHECK (position > 0)
    )
""")


# 7. Quiz attempts table
db.execute("""
    CREATE TABLE IF NOT EXISTS quiz_attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        quiz_id INTEGER NOT NULL,
        total_questions INTEGER NOT NULL,
        correct_answers INTEGER NOT NULL,
        score REAL NOT NULL,
        answers_json TEXT NOT NULL DEFAULT '{}',
        started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME,

        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE,

        FOREIGN KEY (quiz_id)
            REFERENCES quizzes(id)
            ON DELETE CASCADE,

        CHECK (total_questions >= 0),
        CHECK (correct_answers >= 0),
        CHECK (correct_answers <= total_questions),
        CHECK (score >= 0 AND score <= 100)
    )
""")


# 8. Study sessions table
db.execute("""
    CREATE TABLE IF NOT EXISTS study_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        subject_id INTEGER,
        topic TEXT,
        duration_minutes INTEGER NOT NULL DEFAULT 0,
        started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        ended_at DATETIME,
        notes TEXT,

        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE,

        FOREIGN KEY (subject_id)
            REFERENCES subjects(id)
            ON DELETE SET NULL,

        CHECK (duration_minutes >= 0)
    )
""")


# Create indexes for frequently searched records
db.execute("""
    CREATE INDEX IF NOT EXISTS idx_subjects_user
    ON subjects(user_id)
""")

db.execute("""
    CREATE INDEX IF NOT EXISTS idx_notes_user_subject
    ON notes(user_id, subject_id)
""")

db.execute("""
    CREATE INDEX IF NOT EXISTS idx_flashcards_user_subject
    ON flashcards(user_id, subject_id)
""")

db.execute("""
    CREATE INDEX IF NOT EXISTS idx_quizzes_user
    ON quizzes(user_id)
""")

db.execute("""
    CREATE INDEX IF NOT EXISTS idx_questions_quiz
    ON questions(quiz_id, position)
""")

db.execute("""
    CREATE INDEX IF NOT EXISTS idx_attempts_user
    ON quiz_attempts(user_id, completed_at)
""")

db.execute("""
    CREATE INDEX IF NOT EXISTS idx_sessions_user
    ON study_sessions(user_id, started_at)
""")

print("LearnSphere database initialized successfully!")
print("All 8 tables and indexes have been created.")
