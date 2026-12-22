SSO AND ACADEMY (TRAINERCENTRAL): STATUS REPORT

Date: 19 December 2026
Launch: 27 December 2026


🎯 GOAL

Sign in once on sastranidhi.org, then open the Academy, QnA and Vislesaka without signing in again. Logging out of the Academy logs you out of the website too.


📊 AT A GLANCE

🟢 SSO bridge (sso.sastranidhi.org): live and working
🔴 Login server (auth.sastranidhi.org): old version, needs updating
🟠 Website sign-in: uses the test (Development) copy of the login server
🟡 Academy link and sign-out page: ready, not switched on
🟡 TrainerCentral portal: still points at our old test address
🔴 QnA login: broken on the live site
⏸️ Vislesaka login: built, on hold

Everything is waiting on one thing: updating the live login server.


✅ WHAT WE HAVE DONE

Login server
  • Built the Academy sign-in cookie. It's only given to people with a verified email.
  • Fixed the bug where Google login didn't stay signed in.
  • Built a new version that works without Redis. It passed all tests.
  • Made new signing keys, saved privately.
  • Added the Academy and email settings in Catalyst.

Bridge (Academy connector)
  • Tested the full sign-in and logout with the real TrainerCentral portal. It worked.
  • Fixed a bug in the bridge where people came back to the wrong page after signing in.
  • Deployed it on Catalyst with production keys.
  • Set up sso.sastranidhi.org with its own SSL certificate.
  • Sent the public certificate to the TrainerCentral team.

Website
  • Academy links switch to the bridge with one setting.
  • Built a sign-out page for the Academy logout.
  • Got email verification working again.


📝 WHAT THEY ASKED US FOR

✅ Sign-in cookie in the agreed format: built, not live yet
✅ Bridge on a sastranidhi.org address: done
✅ Only return people to our own sites: done
✅ Test certificate and test address: done
✅ Sign-out page for their logout: built, not live yet
✅ Production key made by us, only the public certificate sent: done
✅ Secrets kept only in Catalyst: done
⏳ A time for the final switch: after the login server update
⏳ Use the previous env file for the login server: explained 2 small issues, waiting for OK


⏳ WHAT IS LEFT (IN ORDER)

1. Update the login server.
   Use the old env file without its Redis lines, plus the new version. Put it in a new app, test it, then move auth.sastranidhi.org to it during a call. The old app stays as a backup.

2. Point the website's sign-in at auth.sastranidhi.org.
   First check that both login-server copies share one database, so no accounts go missing.

3. Switch on the Academy.
   Publish the sign-out page and turn on the Academy link. The TrainerCentral team switches their portal at an agreed time. Then run a live test.

4. Fix QnA login.
   Register it on the login server, correct 5 settings, and make one small code fix.

5. Clean up.
   Remove the test accounts and old test files, and reset the test tunnel's token.

6. Later.
   Move the bridge to Production, and finish Vislesaka.

⏱️ About one working day once we get the go-ahead.


⚠️ THINGS TO WATCH

🔑 Signing keys: if the old ones can't be found, users sign in once more with the new ones.
🔒 Academy secret: it must be the same on the login server and the bridge. The login server probably still has the test one.
💾 Backup: the new login server version needs to be saved permanently.
📧 Email limits: Zoho may block the signup email during the launch rush.
✉️ Verified emails only: people with an unverified email can't open the Academy until they verify it.


❓ DECISIONS NEEDED

1. OK to go ahead with the login server update?
2. Can the old signing keys be found, or do we use the new ones?
3. Do both login-server copies use the same database?
4. OK to register QnA on the login server?
5. When do we do the switch (a quiet time, during a call)?


🔒 No passwords or keys are in this report. Secrets stay only in Catalyst and in our private folder.
