# roux fixtures

`money.json` is copied unchanged from roux's `contracts/money.json` (https://github.com/jwcarman/roux),
source commit `eb1eeed255b90a4795ba9941733c11b6b8e5cf9e`.

Its `parse` cases are the contract `parseAmount` is tested against. One case differs by design: `"-5"` expects
"Must not be negative" in roux, but here negatives parse and refusing them is the money input's `min`.

`phone.json` is copied unchanged from roux's `contracts/phone.json`, source commit
`05a14d0c7489389b14d49e676f4643ba526868b1`. `email.json` is copied unchanged from roux's `contracts/email.json`,
source commit `5ebb1bc67799375f2adef2218d2c848faa1ed77a`.
