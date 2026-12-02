export type Category = "vowels" | "consonants" | "words" | "sentences";
export type Difficulty = "beginner" | "intermediate" | "advanced";

export interface Exercise {
  id: string;
  kannadaText: string;
  transliteration: string;
  englishMeaning: string;
  category: Category;
  difficulty: Difficulty;
  orderIndex: number;
}

export const exercises: Exercise[] = [
  // ========== VOWELS (ಸ್ವರಗಳು) ==========
  { id: "v1", kannadaText: "ಅ", transliteration: "a", englishMeaning: "Vowel A", category: "vowels", difficulty: "beginner", orderIndex: 1 },
  { id: "v2", kannadaText: "ಆ", transliteration: "aa", englishMeaning: "Vowel AA", category: "vowels", difficulty: "beginner", orderIndex: 2 },
  { id: "v3", kannadaText: "ಇ", transliteration: "i", englishMeaning: "Vowel I", category: "vowels", difficulty: "beginner", orderIndex: 3 },
  { id: "v4", kannadaText: "ಈ", transliteration: "ee", englishMeaning: "Vowel EE", category: "vowels", difficulty: "beginner", orderIndex: 4 },
  { id: "v5", kannadaText: "ಉ", transliteration: "u", englishMeaning: "Vowel U", category: "vowels", difficulty: "beginner", orderIndex: 5 },
  { id: "v6", kannadaText: "ಊ", transliteration: "oo", englishMeaning: "Vowel OO", category: "vowels", difficulty: "beginner", orderIndex: 6 },
  { id: "v7", kannadaText: "ಋ", transliteration: "ru", englishMeaning: "Vowel RU", category: "vowels", difficulty: "intermediate", orderIndex: 7 },
  { id: "v8", kannadaText: "ಎ", transliteration: "e", englishMeaning: "Vowel E", category: "vowels", difficulty: "beginner", orderIndex: 8 },
  { id: "v9", kannadaText: "ಏ", transliteration: "ae", englishMeaning: "Vowel AE", category: "vowels", difficulty: "beginner", orderIndex: 9 },
  { id: "v10", kannadaText: "ಐ", transliteration: "ai", englishMeaning: "Vowel AI", category: "vowels", difficulty: "intermediate", orderIndex: 10 },
  { id: "v11", kannadaText: "ಒ", transliteration: "o", englishMeaning: "Vowel O", category: "vowels", difficulty: "intermediate", orderIndex: 11 },
  { id: "v12", kannadaText: "ಓ", transliteration: "oe", englishMeaning: "Vowel OE", category: "vowels", difficulty: "intermediate", orderIndex: 12 },
  { id: "v13", kannadaText: "ಔ", transliteration: "au", englishMeaning: "Vowel AU", category: "vowels", difficulty: "intermediate", orderIndex: 13 },
  { id: "v14", kannadaText: "ಅಂ", transliteration: "am", englishMeaning: "Anusvara AM", category: "vowels", difficulty: "advanced", orderIndex: 14 },
  { id: "v15", kannadaText: "ಅಃ", transliteration: "aha", englishMeaning: "Visarga AHA", category: "vowels", difficulty: "advanced", orderIndex: 15 },

  // ========== CONSONANTS (ವ್ಯಂಜನಗಳು) ==========
  { id: "c1", kannadaText: "ಕ", transliteration: "ka", englishMeaning: "Consonant KA", category: "consonants", difficulty: "beginner", orderIndex: 1 },
  { id: "c2", kannadaText: "ಖ", transliteration: "kha", englishMeaning: "Consonant KHA", category: "consonants", difficulty: "intermediate", orderIndex: 2 },
  { id: "c3", kannadaText: "ಗ", transliteration: "ga", englishMeaning: "Consonant GA", category: "consonants", difficulty: "beginner", orderIndex: 3 },
  { id: "c4", kannadaText: "ಘ", transliteration: "gha", englishMeaning: "Consonant GHA", category: "consonants", difficulty: "intermediate", orderIndex: 4 },
  { id: "c5", kannadaText: "ಚ", transliteration: "cha", englishMeaning: "Consonant CHA", category: "consonants", difficulty: "beginner", orderIndex: 5 },
  { id: "c6", kannadaText: "ಛ", transliteration: "chha", englishMeaning: "Consonant CHHA", category: "consonants", difficulty: "intermediate", orderIndex: 6 },
  { id: "c7", kannadaText: "ಜ", transliteration: "ja", englishMeaning: "Consonant JA", category: "consonants", difficulty: "beginner", orderIndex: 7 },
  { id: "c8", kannadaText: "ಝ", transliteration: "jha", englishMeaning: "Consonant JHA", category: "consonants", difficulty: "advanced", orderIndex: 8 },
  { id: "c9", kannadaText: "ಟ", transliteration: "ta", englishMeaning: "Consonant TA (retroflex)", category: "consonants", difficulty: "intermediate", orderIndex: 9 },
  { id: "c10", kannadaText: "ಠ", transliteration: "tha", englishMeaning: "Consonant THA (retroflex)", category: "consonants", difficulty: "advanced", orderIndex: 10 },
  { id: "c11", kannadaText: "ಡ", transliteration: "da", englishMeaning: "Consonant DA (retroflex)", category: "consonants", difficulty: "intermediate", orderIndex: 11 },
  { id: "c12", kannadaText: "ಢ", transliteration: "dha", englishMeaning: "Consonant DHA (retroflex)", category: "consonants", difficulty: "advanced", orderIndex: 12 },
  { id: "c13", kannadaText: "ಣ", transliteration: "na", englishMeaning: "Consonant NA (retroflex)", category: "consonants", difficulty: "advanced", orderIndex: 13 },
  { id: "c14", kannadaText: "ತ", transliteration: "ta", englishMeaning: "Consonant TA (dental)", category: "consonants", difficulty: "beginner", orderIndex: 14 },
  { id: "c15", kannadaText: "ಥ", transliteration: "tha", englishMeaning: "Consonant THA (dental)", category: "consonants", difficulty: "intermediate", orderIndex: 15 },
  { id: "c16", kannadaText: "ದ", transliteration: "da", englishMeaning: "Consonant DA (dental)", category: "consonants", difficulty: "beginner", orderIndex: 16 },
  { id: "c17", kannadaText: "ಧ", transliteration: "dha", englishMeaning: "Consonant DHA (dental)", category: "consonants", difficulty: "intermediate", orderIndex: 17 },
  { id: "c18", kannadaText: "ನ", transliteration: "na", englishMeaning: "Consonant NA", category: "consonants", difficulty: "beginner", orderIndex: 18 },
  { id: "c19", kannadaText: "ಪ", transliteration: "pa", englishMeaning: "Consonant PA", category: "consonants", difficulty: "beginner", orderIndex: 19 },
  { id: "c20", kannadaText: "ಫ", transliteration: "pha", englishMeaning: "Consonant PHA", category: "consonants", difficulty: "intermediate", orderIndex: 20 },
  { id: "c21", kannadaText: "ಬ", transliteration: "ba", englishMeaning: "Consonant BA", category: "consonants", difficulty: "beginner", orderIndex: 21 },
  { id: "c22", kannadaText: "ಭ", transliteration: "bha", englishMeaning: "Consonant BHA", category: "consonants", difficulty: "intermediate", orderIndex: 22 },
  { id: "c23", kannadaText: "ಮ", transliteration: "ma", englishMeaning: "Consonant MA", category: "consonants", difficulty: "beginner", orderIndex: 23 },
  { id: "c24", kannadaText: "ಯ", transliteration: "ya", englishMeaning: "Consonant YA", category: "consonants", difficulty: "intermediate", orderIndex: 24 },
  { id: "c25", kannadaText: "ರ", transliteration: "ra", englishMeaning: "Consonant RA", category: "consonants", difficulty: "intermediate", orderIndex: 25 },
  { id: "c26", kannadaText: "ಲ", transliteration: "la", englishMeaning: "Consonant LA", category: "consonants", difficulty: "intermediate", orderIndex: 26 },
  { id: "c27", kannadaText: "ವ", transliteration: "va", englishMeaning: "Consonant VA", category: "consonants", difficulty: "intermediate", orderIndex: 27 },
  { id: "c28", kannadaText: "ಶ", transliteration: "sha", englishMeaning: "Consonant SHA", category: "consonants", difficulty: "intermediate", orderIndex: 28 },
  { id: "c29", kannadaText: "ಷ", transliteration: "sha", englishMeaning: "Consonant SHA (retroflex)", category: "consonants", difficulty: "advanced", orderIndex: 29 },
  { id: "c30", kannadaText: "ಸ", transliteration: "sa", englishMeaning: "Consonant SA", category: "consonants", difficulty: "beginner", orderIndex: 30 },
  { id: "c31", kannadaText: "ಹ", transliteration: "ha", englishMeaning: "Consonant HA", category: "consonants", difficulty: "beginner", orderIndex: 31 },
  { id: "c32", kannadaText: "ಳ", transliteration: "la", englishMeaning: "Consonant LLA", category: "consonants", difficulty: "advanced", orderIndex: 32 },

  // ========== WORDS (ಪದಗಳು) ==========
  { id: "w1", kannadaText: "ನಮಸ್ಕಾರ", transliteration: "namaskāra", englishMeaning: "Hello / Greetings", category: "words", difficulty: "beginner", orderIndex: 1 },
  { id: "w2", kannadaText: "ನೀರು", transliteration: "nīru", englishMeaning: "Water", category: "words", difficulty: "beginner", orderIndex: 2 },
  { id: "w3", kannadaText: "ಮನೆ", transliteration: "mane", englishMeaning: "House", category: "words", difficulty: "beginner", orderIndex: 3 },
  { id: "w4", kannadaText: "ಹೂವು", transliteration: "hūvu", englishMeaning: "Flower", category: "words", difficulty: "beginner", orderIndex: 4 },
  { id: "w5", kannadaText: "ಅಮ್ಮ", transliteration: "amma", englishMeaning: "Mother", category: "words", difficulty: "beginner", orderIndex: 5 },
  { id: "w6", kannadaText: "ಅಪ್ಪ", transliteration: "appa", englishMeaning: "Father", category: "words", difficulty: "beginner", orderIndex: 6 },
  { id: "w7", kannadaText: "ಅಣ್ಣ", transliteration: "aṇṇa", englishMeaning: "Elder Brother", category: "words", difficulty: "beginner", orderIndex: 7 },
  { id: "w8", kannadaText: "ಅಕ್ಕ", transliteration: "akka", englishMeaning: "Elder Sister", category: "words", difficulty: "beginner", orderIndex: 8 },
  { id: "w9", kannadaText: "ತಂಗಿ", transliteration: "tangi", englishMeaning: "Younger Sister", category: "words", difficulty: "beginner", orderIndex: 9 },
  { id: "w10", kannadaText: "ತಮ್ಮ", transliteration: "tamma", englishMeaning: "Younger Brother", category: "words", difficulty: "beginner", orderIndex: 10 },
  { id: "w11", kannadaText: "ಅನ್ನ", transliteration: "anna", englishMeaning: "Rice / Food", category: "words", difficulty: "beginner", orderIndex: 11 },
  { id: "w12", kannadaText: "ಹಾಲು", transliteration: "hālu", englishMeaning: "Milk", category: "words", difficulty: "beginner", orderIndex: 12 },
  { id: "w13", kannadaText: "ಚಹಾ", transliteration: "chahā", englishMeaning: "Tea", category: "words", difficulty: "beginner", orderIndex: 13 },
  { id: "w14", kannadaText: "ಹಣ್ಣು", transliteration: "haṇṇu", englishMeaning: "Fruit", category: "words", difficulty: "beginner", orderIndex: 14 },
  { id: "w15", kannadaText: "ರೊಟ್ಟಿ", transliteration: "roṭṭi", englishMeaning: "Bread / Roti", category: "words", difficulty: "beginner", orderIndex: 15 },
  { id: "w16", kannadaText: "ಔಷಧಿ", transliteration: "auṣadhi", englishMeaning: "Medicine", category: "words", difficulty: "intermediate", orderIndex: 16 },
  { id: "w17", kannadaText: "ವೈದ್ಯ", transliteration: "vaidya", englishMeaning: "Doctor", category: "words", difficulty: "intermediate", orderIndex: 17 },
  { id: "w18", kannadaText: "ಆಸ್ಪತ್ರೆ", transliteration: "āspatre", englishMeaning: "Hospital", category: "words", difficulty: "intermediate", orderIndex: 18 },
  { id: "w19", kannadaText: "ಬೆಳಕು", transliteration: "beḷaku", englishMeaning: "Light", category: "words", difficulty: "intermediate", orderIndex: 19 },
  { id: "w20", kannadaText: "ಆಕಾಶ", transliteration: "ākāsha", englishMeaning: "Sky", category: "words", difficulty: "intermediate", orderIndex: 20 },
  { id: "w21", kannadaText: "ಧನ್ಯವಾದ", transliteration: "dhanyavāda", englishMeaning: "Thank you", category: "words", difficulty: "intermediate", orderIndex: 21 },
  { id: "w22", kannadaText: "ಸೂರ್ಯ", transliteration: "sūrya", englishMeaning: "Sun", category: "words", difficulty: "intermediate", orderIndex: 22 },
  { id: "w23", kannadaText: "ಚಂದ್ರ", transliteration: "chandra", englishMeaning: "Moon", category: "words", difficulty: "advanced", orderIndex: 23 },
  { id: "w24", kannadaText: "ಆರೋಗ್ಯ", transliteration: "ārōgya", englishMeaning: "Health", category: "words", difficulty: "advanced", orderIndex: 24 },
  { id: "w25", kannadaText: "ನಿದ್ರೆ", transliteration: "nidre", englishMeaning: "Sleep", category: "words", difficulty: "intermediate", orderIndex: 25 },
  { id: "w26", kannadaText: "ಸ್ನಾನ", transliteration: "snāna", englishMeaning: "Bath", category: "words", difficulty: "intermediate", orderIndex: 26 },
  { id: "w27", kannadaText: "ಬಟ್ಟೆ", transliteration: "baṭṭe", englishMeaning: "Clothes", category: "words", difficulty: "intermediate", orderIndex: 27 },
  { id: "w28", kannadaText: "ಪುಸ್ತಕ", transliteration: "pustaka", englishMeaning: "Book", category: "words", difficulty: "intermediate", orderIndex: 28 },
  { id: "w29", kannadaText: "ಶಾಲೆ", transliteration: "shāle", englishMeaning: "School", category: "words", difficulty: "beginner", orderIndex: 29 },
  { id: "w30", kannadaText: "ಊಟ", transliteration: "ūṭa", englishMeaning: "Meal", category: "words", difficulty: "beginner", orderIndex: 30 },
  { id: "w31", kannadaText: "ಬಸ್ಸು", transliteration: "bassu", englishMeaning: "Bus", category: "words", difficulty: "beginner", orderIndex: 31 },
  { id: "w32", kannadaText: "ರೈಲು", transliteration: "railu", englishMeaning: "Train", category: "words", difficulty: "intermediate", orderIndex: 32 },
  { id: "w33", kannadaText: "ಕಾರು", transliteration: "kāru", englishMeaning: "Car", category: "words", difficulty: "beginner", orderIndex: 33 },
  { id: "w34", kannadaText: "ಮರ", transliteration: "mara", englishMeaning: "Tree", category: "words", difficulty: "beginner", orderIndex: 34 },
  { id: "w35", kannadaText: "ಪಕ್ಷಿ", transliteration: "pakshi", englishMeaning: "Bird", category: "words", difficulty: "intermediate", orderIndex: 35 },

  // ========== SENTENCES (ವಾಕ್ಯಗಳು) ==========
  { id: "s1", kannadaText: "ನನಗೆ ನೀರು ಬೇಕು", transliteration: "nanage nīru bēku", englishMeaning: "I need water", category: "sentences", difficulty: "beginner", orderIndex: 1 },
  { id: "s2", kannadaText: "ನನ್ನ ಹೆಸರು", transliteration: "nanna hesaru", englishMeaning: "My name is", category: "sentences", difficulty: "beginner", orderIndex: 2 },
  { id: "s3", kannadaText: "ನಾನು ಚೆನ್ನಾಗಿದ್ದೇನೆ", transliteration: "nānu chennāgiddēne", englishMeaning: "I am fine", category: "sentences", difficulty: "beginner", orderIndex: 3 },
  { id: "s4", kannadaText: "ದಯವಿಟ್ಟು ಸಹಾಯ ಮಾಡಿ", transliteration: "dayaviṭṭu sahāya māḍi", englishMeaning: "Please help me", category: "sentences", difficulty: "intermediate", orderIndex: 4 },
  { id: "s5", kannadaText: "ನಾನು ಮನೆಗೆ ಹೋಗಬೇಕು", transliteration: "nānu manege hōgabēku", englishMeaning: "I need to go home", category: "sentences", difficulty: "intermediate", orderIndex: 5 },
  { id: "s6", kannadaText: "ಇಂದು ಹವಾಮಾನ ಚೆನ್ನಾಗಿದೆ", transliteration: "indu havāmāna chennāgide", englishMeaning: "The weather is nice today", category: "sentences", difficulty: "intermediate", orderIndex: 6 },
  { id: "s7", kannadaText: "ನನಗೆ ಹಸಿವಾಗಿದೆ", transliteration: "nanage hasivāgide", englishMeaning: "I am hungry", category: "sentences", difficulty: "beginner", orderIndex: 7 },
  { id: "s8", kannadaText: "ನಿಮ್ಮ ಹೆಸರೇನು", transliteration: "nimma hesarēnu", englishMeaning: "What is your name?", category: "sentences", difficulty: "intermediate", orderIndex: 8 },
  { id: "s9", kannadaText: "ನಾನು ಕನ್ನಡ ಕಲಿಯುತ್ತಿದ್ದೇನೆ", transliteration: "nānu kannaḍa kaliyuttiddēne", englishMeaning: "I am learning Kannada", category: "sentences", difficulty: "advanced", orderIndex: 9 },
  { id: "s10", kannadaText: "ನಿಮಗೆ ಧನ್ಯವಾದಗಳು", transliteration: "nimage dhanyavādagaḷu", englishMeaning: "Thank you very much", category: "sentences", difficulty: "advanced", orderIndex: 10 },
  { id: "s11", kannadaText: "ನನಗೆ ಔಷಧಿ ಬೇಕು", transliteration: "nanage auṣadhi bēku", englishMeaning: "I need medicine", category: "sentences", difficulty: "intermediate", orderIndex: 11 },
  { id: "s12", kannadaText: "ನನಗೆ ನಿದ್ರೆ ಬರುತ್ತಿದೆ", transliteration: "nanage nidre baruttide", englishMeaning: "I feel sleepy", category: "sentences", difficulty: "intermediate", orderIndex: 12 },
  { id: "s13", kannadaText: "ನನಗೆ ಚಹಾ ಬೇಕು", transliteration: "nanage chahā bēku", englishMeaning: "I want tea", category: "sentences", difficulty: "beginner", orderIndex: 13 },
  { id: "s14", kannadaText: "ನನಗೆ ಊಟ ಬೇಕು", transliteration: "nanage ūṭa bēku", englishMeaning: "I want food", category: "sentences", difficulty: "beginner", orderIndex: 14 },
  { id: "s15", kannadaText: "ನನಗೆ ನೋವು ಆಗುತ್ತಿದೆ", transliteration: "nanage nōvu āguttide", englishMeaning: "I am in pain", category: "sentences", difficulty: "intermediate", orderIndex: 15 },
  { id: "s16", kannadaText: "ವೈದ್ಯರನ್ನು ಕರೆಯಿರಿ", transliteration: "vaidyarannu kareyiri", englishMeaning: "Please call the doctor", category: "sentences", difficulty: "advanced", orderIndex: 16 },
  { id: "s17", kannadaText: "ನಾನು ಶೌಚಾಲಯಕ್ಕೆ ಹೋಗಬೇಕು", transliteration: "nānu shauchālayakke hōgabēku", englishMeaning: "I need to use the toilet", category: "sentences", difficulty: "advanced", orderIndex: 17 },
  { id: "s18", kannadaText: "ಶುಭೋದಯ", transliteration: "shubhōdaya", englishMeaning: "Good morning", category: "sentences", difficulty: "beginner", orderIndex: 18 },
  { id: "s19", kannadaText: "ಶುಭ ರಾತ್ರಿ", transliteration: "shubha rātri", englishMeaning: "Good night", category: "sentences", difficulty: "beginner", orderIndex: 19 },
  { id: "s20", kannadaText: "ಹೇಗಿದ್ದೀರಿ?", transliteration: "hēgiddīri?", englishMeaning: "How are you?", category: "sentences", difficulty: "intermediate", orderIndex: 20 },
];

export function getExercisesByCategory(category: Category): Exercise[] {
  return exercises.filter((e) => e.category === category).sort((a, b) => a.orderIndex - b.orderIndex);
}

export function getExerciseById(id: string): Exercise | undefined {
  return exercises.find((e) => e.id === id);
}
