# replymate-insertion-lab

Test lab only. No product code, no secrets, no real-site automation.

Questions it answers with CI evidence:

1. Which text-insertion strategy survives which editor type (readback AND app state, e.g. the Send button enables)?
2. Can a user-picked locator be re-found after DOM changes, and does it fail safely (never a silent wrong match)?

The lab extension never clicks Send. Fixtures count any send click and the tests assert it stays 0.

Results: every PR gets a comment (REPORT) and the job summary shows the same tables.
