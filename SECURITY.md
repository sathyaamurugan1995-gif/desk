# Security and deployment

## Desk Chat

The chat client uses Firebase Authentication and a shared Firestore `messages` collection. Authentication alone is not a complete authorization policy, and the client cannot establish whether backend rules are securely deployed.

Before exposing the chat to real users:

1. Review the existing Firestore rules in the Firebase console.
2. Limit message access to explicitly authorized workspace members. Do not rely on hiding the app URL or client-side checks.
3. Validate sender identity against the authenticated UID, validate field types and message size, and reject unauthorized edits or deletions on the server.
4. Test allowed and denied reads/writes using the Firebase Emulator Suite and test accounts before deploying rules.
5. Restrict authorized domains and review account provisioning, abuse controls, and applicable data retention requirements.
6. Do not share confidential text until the real backend access policy has been audited. The chat does not provide end-to-end encryption.

The client enforces a 4,000-character message limit for usability; only server-side rules can enforce it for all callers. This update does not deploy Firebase rules or modify authentication settings.

## Reporting a vulnerability

Avoid posting credentials, private messages, real user identifiers, or exploit details in public issues. Contact the maintainer privately through an available contact method on their GitHub profile.
