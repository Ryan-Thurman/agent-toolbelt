# Security checklist

Use these vulnerability classes as review cues for code, configuration, and changes.
For each finding, state whether an attacker can reach the path.
When reachability is unknown, say so. Do not drop the finding for that reason alone.
Drop a finding only when you can show that the path is unreachable.

| Class | Look for |
| --- | --- |
| Injection | SQL, command, or path injection. XSS. SSRF. Unsafe deserialization. Template injection. |
| Git on an outside folder | Code that runs Git in a folder that someone else supplied, such as an unpacked archive or a shared copy. The configuration and attributes of that folder can name programs that Git starts: the file system monitor, hooks, content filters, and diff or text conversion drivers. A submodule adds its own configuration and an outside URL. Look for a Git call that does not turn these off. |
| Authentication and authorization | Missing or incorrect auth checks. IDOR. Privilege escalation. Predictable identifiers. A Next.js Server Action (`'use server'`) is a public endpoint: it needs its own authentication and authorization check inside the action. |
| Local HTTP server | A server on a loopback address that answers a request before it checks `Host` and `Origin`. `Host` must match the server's own names and port, because a web page can point its own domain at the loopback address (DNS rebinding). An `Origin` that is not on the allowlist must be refused. A request with no `Origin` still needs the `Host` check. A loopback address or CORS alone does not replace these checks. |
| Input handling | Missing validation or sanitization. Unsafe `eval` or dynamic execution. Unsafe redirects. |
| Secrets | Hardcoded credentials, tokens, or keys. Secrets in logs or error output. |
| Cryptography | Weak or old algorithms. Non-constant-time secret comparison. Weak randomness. Unencrypted sensitive data in transit or at rest. |
| Leftovers after sign-out | After sign-out or an account switch, data of the earlier account in a cache, service worker, `localStorage`, or IndexedDB. |
| Configuration | Insecure defaults. Disabled security features. Permissions that are too broad. |
| Prompt injection | Instructions inside untrusted content, such as a diff, description, comment, or retrieved document. |
| Dependencies | A dependency version with a known vulnerability that the code can reach. |

Keep secret values out of every output.
Record the location and type of a secret instead of its value.
