const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

// ─────────────────────────────────────────────
// PASTE YOUR SUPABASE KEYS HERE
// ─────────────────────────────────────────────
const SUPABASE_URL = 'https://dquivktuwoqprjzhscix.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRxdWl2a3R1d29xcHJqemhzY2l4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUzMjkzNzEsImV4cCI6MjA5MDkwNTM3MX0.0ZH-lZuWXqFgy1i4GAR53eQH7nbuWArwImrp4AKW-PU';
// ─────────────────────────────────────────────

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const app = express();
const PORT = process.env.PORT || 3001;
const TOTAL_SUPPLY = 99;

app.use(cors());
app.use(express.json());

// ─────────────────────────────────────────────
// HEALTH CHECK
// GET /health
// Just confirms the server is running
// ─────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Mint server is running.' });
});

// ─────────────────────────────────────────────
// PROGRESS
// GET /progress
// Returns how many NFTs have been minted so far
// ─────────────────────────────────────────────
app.get('/progress', async (req, res) => {
  try {
    const { count, error } = await supabase
      .from('mints')
      .select('*', { count: 'exact', head: true });

    if (error) throw error;

    const minted = count || 0;
    const remaining = TOTAL_SUPPLY - minted;

    res.json({
      minted_count: minted,
      remaining: remaining,
      total_supply: TOTAL_SUPPLY,
      minted_out: minted >= TOTAL_SUPPLY
    });

  } catch (err) {
    console.error('Progress error:', err.message);
    res.status(500).json({ error: 'Could not fetch progress.' });
  }
});

// ─────────────────────────────────────────────
// MINT
// POST /mint
// Body: { discord_username: "username" }
// Assigns a random unclaimed NFT to the user
// ─────────────────────────────────────────────
app.post('/mint', async (req, res) => {
  try {
    const { discord_username } = req.body;

    // ── 1. Validate input ──
    if (!discord_username || discord_username.trim().length < 2) {
      return res.status(400).json({
        error: 'invalid_input',
        message: 'Please provide a valid Discord username.'
      });
    }

    const username = discord_username.trim().toLowerCase();

    // ── 2. Check if this username already minted ──
    const { data: existingMint, error: mintCheckError } = await supabase
      .from('mints')
      .select('nft_number')
      .eq('discord_username', username)
      .single();

    if (mintCheckError && mintCheckError.code !== 'PGRST116') {
      // PGRST116 = no rows found, which is fine
      throw mintCheckError;
    }

    if (existingMint) {
      // Username already minted — fetch their NFT and return it
      const { data: nftData, error: nftError } = await supabase
        .from('nfts')
        .select('nft_number, image_url')
        .eq('nft_number', existingMint.nft_number)
        .single();

      if (nftError) throw nftError;

      return res.status(200).json({
        error: 'already_minted',
        message: 'This Discord username has already minted.',
        nft: nftData
      });
    }

    // ── 3. Check if collection is fully minted out ──
    const { count: mintedCount, error: countError } = await supabase
      .from('mints')
      .select('*', { count: 'exact', head: true });

    if (countError) throw countError;

    if ((mintedCount || 0) >= TOTAL_SUPPLY) {
      return res.status(200).json({
        error: 'minted_out',
        message: 'All NFTs have been minted. The collection is sold out.'
      });
    }

    // ── 4. Pick a random unclaimed NFT ──
    const { data: unclaimedNFTs, error: fetchError } = await supabase
      .from('nfts')
      .select('nft_number, image_url')
      .eq('is_minted', false)
      .limit(50); // grab 50 unclaimed, pick random from those

    if (fetchError) throw fetchError;

    if (!unclaimedNFTs || unclaimedNFTs.length === 0) {
      return res.status(200).json({
        error: 'minted_out',
        message: 'All NFTs have been minted. The collection is sold out.'
      });
    }

    // Pick a random one from the batch
    const randomIndex = Math.floor(Math.random() * unclaimedNFTs.length);
    const chosenNFT = unclaimedNFTs[randomIndex];

    // ── 5. Mark NFT as minted in nfts table ──
    const { error: updateError } = await supabase
      .from('nfts')
      .update({ is_minted: true })
      .eq('nft_number', chosenNFT.nft_number);

    if (updateError) throw updateError;

    // ── 6. Record the mint in mints table ──
    const { error: insertError } = await supabase
      .from('mints')
      .insert({
        discord_username: username,
        nft_number: chosenNFT.nft_number,
        minted_at: new Date().toISOString()
      });

    if (insertError) throw insertError;

    // ── 7. Return the minted NFT to the frontend ──
    res.status(200).json({
      success: true,
      message: 'NFT minted successfully.',
      nft: {
        nft_number: chosenNFT.nft_number,
        image_url: chosenNFT.image_url
      }
    });

  } catch (err) {
    console.error('Mint error:', err.message);
    res.status(500).json({
      error: 'server_error',
      message: 'Something went wrong. Please try again.'
    });
  }
});

// ─────────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Mint server running on port ${PORT}`);
});
