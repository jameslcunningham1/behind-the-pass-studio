# Silverhouse Radon Month Email Kit

January is National Radon Action Month. Each weekday this finds homes just listed in your market and sends the listing agent one short email, from your own Gmail, asking if they have a buyer or seller who needs a radon test. It sends up to 50 a day, one a minute, and stops by itself after January 31.

**Who it's for:** markets that can take radon bookings today. Nashville, Springfield and Memphis are filled in. Raleigh is filled in too, but check with James before you start it.

## What you do

1. Download this file.
2. Open the Claude desktop app and sign in. Open the Code tab, attach this file and type: **Set this up for me.**
3. Answer Claude's questions. Sign in to Google and FIRE Hub yourself when asked.
4. Read the preview email in your inbox and look over the list. Nothing goes to agents until you say yes.
5. When an agent answers, reply yourself the same day. If they want something to share, send the PROOF version of your market's radon flyer. Never send an agent the PRESS version: it has cut marks and is only for the print shop.

---

# Instructions for Claude

The person who gave you this file wants this campaign set up for their market. Go one step at a time in plain language; they may not be technical. Do the work yourself and only stop where a step needs them.

1. Ask for their name, title, market, cell, Silverhouse email and business mailing address. The mailing address goes in the signature because U.S. law (CAN-SPAM) requires one in marketing email; keep it. Ask if their market can take radon bookings right now. If not, stop. Ask if their inspectors are trained in radon testing, hold any certification or license their state requires, and will walk each client through the results, because the email says so. If not, stop. If the market is Raleigh, ask if James has approved starting. If not, stop.
2. Make a folder "Silverhouse Radon Month" in their Documents, next to "Silverhouse Under Contract" if they have that one. Write every file below into it exactly as shown, using the names on the FILE lines. Leave the marker lines out. Do not change anything in the "Silverhouse Under Contract" folder; this campaign only reads its do-not-email list.
3. Check Python 3.10 or newer is installed (install it if not, with their OK), then run `python -m pip install homeharvest pandas`.
4. Fill in config.json. Copy page, timezone, local_fact, cities and counties for their market from markets.json, and show them the cities so they can correct them. Then run `python radon.py setup`. It creates sender.json with a private token, plus email.txt and sender.gs. Never show or share the token.
5. Set up the Google sender, in the browser, signed in as their Silverhouse account. At script.google.com make a NEW project named "Silverhouse Radon Month" (never paste over the under-contract one), replace all the code with sender.gs and save. Then Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone. "Anyone" is needed so the computer can reach it; requests without the token are refused. Google will ask them to approve access: they read and approve that screen themselves. Put the web app address (ends in /exec) in "url" in sender.json.
6. Run `python radon.py status` (expect "ok": true and "can_send_as": true), then `python radon.py preview`. Ask them to read the preview in their inbox. Wording changes go in email-template.txt, then run setup and preview again.
7. Do the first run with them, following daily-task.md, but stop after finalize. Show them the list in work/send.json. Send only after they say yes.
8. Ask if they want it to run every weekday. If yes, create a scheduled task Monday to Friday, at least an hour after their under-contract emails, using daily-task.md with {{FOLDER}} replaced by the full folder path. The computer has to be on and the Claude app open at that time.

To stop: `python radon.py stop` stops today's sending. Turning off the scheduled task stops the daily run. If sender.gs ever changes, paste it in again and use Deploy > Manage deployments > Edit > New version, which keeps the same address.

---

# Files
