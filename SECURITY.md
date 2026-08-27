# Security Policy

## Reporting a Vulnerability

If you believe you have found a security issue in dsh-mic-dictation, please report it privately instead of opening a public issue.

Open a private security advisory at:

https://github.com/Kilganon725/dsh-mic-dictation/security/advisories/new

Include a short description, affected versions, and steps to reproduce when possible.

## Scope

This plugin is a browser-side UI addition. It does not collect, store, or transmit conversation text on its own. Speech recognition is performed by the browser built-in SpeechRecognition implementation, which may send audio to the browser vendor speech service.

## Installing third-party plugins

Installing any DeepSeek Harness plugin runs third-party code with your permissions. Review the source before installing, and avoid dictating sensitive information if you do not trust the browser speech service.
