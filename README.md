# Kannada Speech Aid

Multi-user Kannada speech-therapy platform with a React frontend and a MySQL-backed API.

## Local setup

1. Create a MySQL user with access only to the `kannada_speak_aid` database, then copy `.env.example` to `.env` and set its credentials.
2. Run `npm install`.
3. Run `npm run server:migrate` once. It creates missing tables without deleting existing data. Only set `RESET_DATABASE=true` when you explicitly want to erase the local database.
4. Start the API with `npm run server:start` and the UI with `npm run dev`.

The API scopes every record to its owner or assigned therapist. Therapist self-registration is disabled by default; provision staff accounts through a trusted administrator or set `THERAPIST_SIGNUP_ENABLED=true` only in a controlled environment.

For deployment, configure a strong `JWT_SECRET`, set `CORS_ORIGIN` to the public frontend address, and run the API behind HTTPS with a managed MySQL instance.
