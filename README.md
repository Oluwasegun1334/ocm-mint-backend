# Oluwasegun's Community Mint — Backend

## SETUP INSTRUCTIONS

### Step 1 — Add Your Supabase Keys
Open `server.js` and find these two lines near the top:

```
const SUPABASE_URL = 'YOUR_PROJECT_URL_HERE';
const SUPABASE_KEY = 'YOUR_ANON_KEY_HERE';
```

Replace them with your actual keys from Supabase.

---

### Step 2 — Install Dependencies
Open your terminal inside this folder and run:

```
npm install
```

---

### Step 3 — Test Locally
```
npm start
```

You should see: ✅ Mint server running on port 3001

---

### Step 4 — Deploy to Render
1. Upload this folder to GitHub
2. Go to render.com
3. Create a new Web Service
4. Connect your GitHub repo
5. Set Start Command to: `npm start`
6. Deploy — Render gives you a live URL

---

## ENDPOINTS

| Method | Endpoint   | Description                        |
|--------|------------|------------------------------------|
| GET    | /health    | Check server is running            |
| GET    | /progress  | Get minted count and remaining     |
| POST   | /mint      | Mint an NFT with Discord username  |

---

## MINT REQUEST EXAMPLE

POST /mint
Body: { "discord_username": "oluwasegun" }

Success Response:
{
  "success": true,
  "nft": {
    "nft_number": 347,
    "image_url": "https://..."
  }
}
