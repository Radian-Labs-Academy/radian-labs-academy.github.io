# Radian Labs website

Static site for https://radian-labs-academy.github.io/

## Enabling enrolment (Razorpay)
1. In the Razorpay dashboard, create a Payment Link for the $2/year membership (collect name + email).
2. Open `app.js`, find `RAZORPAY_PAYMENT_LINK` at the end of the file, and paste the link between the quotes.
3. Commit/push. Every "Join" button then goes to Razorpay checkout, and the waitlist form on /join is hidden automatically.

Until the link is set, /join honestly says enrolment is opening soon and offers an email waitlist.
