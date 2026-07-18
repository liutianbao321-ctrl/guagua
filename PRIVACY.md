# Privacy Notes

This repository is a local single-user preview, not a hosted service privacy policy.

## Local data

By default, sessions and messages are stored in `data/guagua.db`, while uploaded files are stored under `data/uploads/`. These paths are excluded from Git.

## Model processing

When a user requests a reading, relevant text is sent to the configured DashScope model. Palm, face and home-layout modes may also send selected images to the configured vision model. Review DashScope terms and retention policies before use.

## Operator responsibilities

Anyone deploying a modified version is independently responsible for:

- giving users clear notice and obtaining necessary consent;
- isolating each user's sessions and attachments;
- providing deletion and retention controls;
- preventing unauthorized access and abuse;
- protecting API keys and database credentials;
- complying with privacy, biometric and consumer-protection rules that apply to the deployment.

Do not upload government IDs, medical images, children's images, intimate images or third-party content you are not authorized to process.

