# Run AXO MD Bot on Android — No Computer Needed

You only need your Android phone. This guide uses Termux, a free app that lets your phone run the bot like a small computer.

> Warning: use a spare WhatsApp number for testing only, never your main number. These bots use unofficial methods and a number can get banned.

## Step 1 — Install Termux

1. On your phone, open Chrome and go to: https://f-droid.org/packages/com.termux/
2. Download and install Termux from there.
3. Do NOT use the Play Store version — it is old and broken.
4. Open Termux once and let it finish setting up.

## Step 2 — Install Node.js

In Termux, type these lines one by one. Long-press to paste if you copied them.

```
pkg update && pkg upgrade -y
pkg install nodejs git unzip -y
node --version
```

`node --version` should show v18 or higher (v20 is best). If it shows an old version, run `pkg update` again.

## Step 3 — Download the bot

1. Download the `axo-md-bot.zip` file I sent you, on your phone.
2. In Termux, run:

```
termux-setup-storage
```

Tap Allow when it asks for storage permission.

3. Then run:

```
cd ~
unzip ~/storage/downloads/axo-md-bot.zip -d axo-bot
cd axo-bot/whatsapp-md-bot-starter
npm install
```

This install takes a few minutes. Keep Termux open and your phone awake. If the download folder is different, check your Downloads folder name — it is usually `storage/downloads`.

If `unzip` says the file is not found, move the ZIP into Downloads first, then try again.

## Step 4 — Start the pairing website

In Termux, run:

```
npm run pair
```

Leave Termux open. Now open Chrome on the same phone and go to:

```
http://localhost:3000
```

You will see the "AXO MD Pairing" page.

## Step 5 — Pair your spare number

1. On the pairing page, type your spare WhatsApp number with country code, for example `923001234567`. No `+`, no spaces, no leading `0`.
2. Tap **Get Pairing Code**. You will see an 8-letter code, like `ABCD-1234`.
3. On the phone with that spare number, open WhatsApp > Settings > Linked Devices > Link a Device > **Link with phone number instead** > type the code.
4. The page will change to Connected.

Your bot is now running. In WhatsApp, send:

```
/menu
/ping
```

The bot should reply. All commands start with `/`, not `.`.

## Step 6 — Keep it running

- The bot only works while Termux is open and running. If you close Termux or restart your phone, run `npm run pair` again.
- To stop the bot, press `Ctrl + C` in Termux (on the on-screen keyboard, hold Volume Down + C, or use the Termux extra keys).
- Keep your phone charged and on Wi-Fi or mobile data. Turn off battery optimisation for Termux so Android does not kill it: Settings > Apps > Termux > Battery > Unrestricted.
- In Termux, you can also run `termux-wake-lock` before starting the bot, to keep it awake.

## If something goes wrong

- **"node: command not found"** — run Step 2 again.
- **"npm install" fails** — check internet, then run `npm install` again.
- **Pairing code does not work / expires** — codes expire fast. Tap Get Pairing Code again for a fresh one and enter it quickly.
- **Bot does not reply to /menu** — check Termux is still open and shows "Connected", and that you messaged the same spare number that is paired.
- **Owner commands like /mode do not work** — set your owner number first. Stop the bot (Ctrl + C), then start it like this, using your own number with country code:
  ```
  OWNER_NUMBER=923001234567 npm run pair
  ```
