# End-to-end check results

Run: 2026-12-29T15:54:53.034Z

| Check | Result |
| --- | --- |
| Setup refuses a wrong setup code | pass |
| First owner account is created with the setup code | pass |
| Setup closes once an owner exists | pass |
| Sign in refuses a wrong password | pass |
| Owner can sign in | pass |
| Signed-in owner sees the admin dashboard | pass |
| Admin is closed without signing in | pass |
| Admin actions refuse callers who are not signed in | pass |
| Photo upload is saved on the server | pass |
| Upload refuses a file that is not a photo | pass |
| Upload refuses a file over 4 MB | pass |
| Uploaded photo is served | pass |
| Uploaded photo is resized | pass |
| Uploaded photo is still there after a redeploy | pass |
| Admin stays signed in after a redeploy | pass |
| Cash order is placed | pass |
| Cash order takes stock off the count | pass |
| Order larger than the stock is refused | pass |
| Price sent by the browser is ignored | pass |
| Delivered cash order is marked paid and gets an invoice number | pass |
| Online checkout creates a pending order and a Razorpay order | pass |
| A wrong payment signature is refused | pass |
| A correct payment is confirmed on the server | pass |
| A payment for the wrong amount does not mark the order paid | pass |
| Webhook with a bad signature is refused | pass |
| Webhook marks a captured payment as paid | pass |
| The same webhook event twice is handled once | pass |
| A repeated payment event does not take stock twice | pass |
| One payment is recorded on one order only | pass |
| Partial refund | pass |
| Refund larger than what is left is refused | pass |
| Full refund of the rest | pass |
| Refunds are in the activity log | pass |
| Editors cannot make refunds | pass |
| 20 shoppers at once for 5 items: exactly 5 orders go through | pass |
| Deleting a photo removes the file | pass |
| Log cleaning hides emails, phone numbers, long numbers, addresses and passwords | pass |
| Server log holds no customer, staff or secret values | pass |
