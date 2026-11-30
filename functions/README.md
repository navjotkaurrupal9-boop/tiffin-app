# functions/ (Firebase Cloud Functions, Node.js)

Server-side business logic. Clients never write to the database directly, so rules (like the cutoff) cannot be bypassed.
Each file has a header comment with its owner and task.

Setup once Firebase is initialised (`firebase init functions`): `cd functions && npm install`.
