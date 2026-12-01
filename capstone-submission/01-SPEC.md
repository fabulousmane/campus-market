# Campus Market: one-page spec

**Problem:** two buyers think they got the same second-hand item and nobody knows who owns it.
**Goal:** students list items. A buyer places a 15-minute hold. Exactly one buyer can hold an item at a time. The seller marks it Sold.

## Core journey

1. Browse the items. 2. Tap Hold on an item. 3. See a countdown. 4. Confirm the purchase, or let the hold expire.

## In scope

- 12 invented items and 8 invented demo users (fake names, fake contact numbers).
- Demo sign-in: a fake phone number plus one shared demo password, shown on the sign-in screen. The server checks the session on every call.
- Hold, countdown, buyer cancels their own active hold, demo-wallet purchase, seller marks Sold, seller edits or removes their own item.
- Contact details shown only to the current holder and the seller.

## Out of scope

Real payment processing or wallet top-ups, chat, photo upload, real accounts or passwords, search, notifications, delivery, seller ratings (stretch S2), reports.

## States

An item is **Listed**, **Held** or **Sold**. The status is worked out on every read, never stored as "Held": Sold if the sold flag is set; Held if an unexpired hold exists; otherwise Listed. A hold is one stored value with a 15-minute expiry, so an expired hold disappears by itself, even if the buyer closes the app.

## Requirements (each line becomes one test)

1. **Browse:** Given the 12 seeded items, when anyone lists them, then each shows title, price in naira, seller name and a status of Listed, Held or Sold, and never a contact detail.
2. **Sign in:** Given a demo number and the demo password, when someone signs in, then they get a session for that user. An empty, unknown or wrong pair returns INVALID_LOGIN and no session.
3. **Hold:** Given a Listed item and a signed-in buyer who is not the seller, when the buyer presses Hold, then the item is Held for that buyer and the reply carries the expiry time.
4. **Two at once (the rule that can break):** Given a Listed item, when two buyers press Hold at the same instant, then exactly one succeeds and the other gets ALREADY_HELD. With 50 simultaneous holds, exactly one wins.
5. **Same buyer twice:** Given the holder, when they press Hold again, then they get the same hold back and nothing is duplicated.
6. **Expiry:** Given a Held item whose time has run out, when anyone reads it, then it is Listed again and another buyer can hold it.
7. **Own item:** Given a seller, when they try to hold their own item, then CANNOT_HOLD_OWN.
8. **Sold:** Given an item that is not Sold, when its seller marks it Sold, then it is Sold and refuses new holds with ITEM_SOLD. Anyone else gets NOT_SELLER and nothing changes. Marking Sold twice gives the same result.
9. **Confirm:** Given a live hold, when the holder confirms the purchase, then the seller sees "buyer confirmed". A non-holder gets NOT_HOLDER, and an expired hold gets HOLD_EXPIRED. Confirming does not extend the hold.
10. **Contact privacy:** Given an item, when a reader is neither the current holder nor the seller, then the reply contains no contact field at all.
11. **Own items only:** Given an item, when its seller edits or removes it, then the change is saved; when another user tries, then NOT_SELLER and the item is unchanged. A Sold item cannot be edited or removed.
12. **Bad input:** Given a title that is empty or over 60 characters, or a price that is not a whole naira from 1 to 10,000,000, then INVALID_INPUT and nothing is saved.
13. **Cancel hold:** Given a live hold, when its authenticated holder cancels it, then the store atomically releases that holder's hold, the item reads as Listed again, and another buyer can hold it. A different buyer receives NOT_HOLDER without changing the active hold. A missing or expired hold returns HOLD_EXPIRED.
14. **Demo purchase:** Given a live hold, when its holder confirms and chooses the demo account, then the store atomically debits the item price from their ₦10,000 demo balance, marks the item Sold, records the buyer, and releases the hold. A balance below the price reports insufficient funds and changes nothing. Choosing online payment says it is unavailable and changes nothing. A repeated successful request never charges twice; a Sold listing displays “Out of stock.” No real money is moved.

Every error has one shape: an object with a `code` and a plain-language `message`, never a stack trace.

## Constraints and assumptions (change any that are wrong)

- A hold lasts 15 minutes; the store's expiry is the clock, not the browser.
- The countdown on screen counts down to the expiry time the server sent.
- Demo credentials are fake and visible on the screen; this is a presentation gate, not security. No real number or password may ever be used.
- All data is invented. Nothing personal is stored.
- Each demo account starts with a fictional ₦10,000 wallet balance. Wallet debits are simulation-only; no payment provider or top-up is implemented.

## Edge cases and one likely-missed edge case

Edge cases: a hold at the exact expiry moment; two buyers on the last second of a hold; a seller marking Sold while a hold is live; the holder confirming just after expiry; a double-tap on Hold; a cancellation racing with expiry or another buyer's acquisition.

**Likely missed:** checking "is it held?" and then writing the hold as two steps lets both buyers win. The hold must be a single atomic set-if-absent command with an expiry.

## Stack and build slices

Next.js with TypeScript on Vercel (free plan) and Redis from the Vercel marketplace. Tests use Vitest against an in-memory store and the Redis store through one store interface, so the same contract tests run on both.

1. Walking skeleton: repo, one page, one route, deployed link.
2. Browse and sign-in.
3. Hold and the two-at-once test.
4. Confirm, Sold, edit and remove.
5. Polish, the live check on a phone, and the 3 to 4 minute demo video.

Each slice: failing test, code, merge on its own branch, deployed link checked.
