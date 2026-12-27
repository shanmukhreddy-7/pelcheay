# PELCHEY release and package plan

The public game and repository are the two competition deliverables. The archives below are optional handoffs. The version numbers identify builds. They do not imply that a GitHub release or registry package has been published.

| Version | Scope | Release gate |
| --- | --- | --- |
| 4.0.0 | Round 2 baseline with default sound and the four-lamp finale | Reference commit `106e0f6` |
| 4.1.0 | Submission candidate with five illustrated launchers and deliberate swipe ignition | Pass individual effects, combined stress, input, audio, offline and upgrade checks, then verify public links |
| 4.1.1 | Reserved for a reproducible blocking bug before the submission freeze | Repeat all checks and document the fix before release |
| 4.2.0 | Possible separate development release for reduced flashes and keyboard placement | Keep separate from the submitted game and repository during evaluation |

**Submission freeze** — Keep the competition links and their content unchanged after submission and no later than 27 December 2026 at 8 PM IST. No automatic deployments or scheduled releases are planned.

## Optional distribution files

| Archive | Audience | Contents |
| --- | --- | --- |
| `pelchey-web-4.1.0.zip` | Players and static hosts | HTML, scripts, styles, manifest, service worker, artwork, libraries and licenses |
| `pelchey-source-4.1.0.zip` | Reviewers and developers | Complete tracked project, including tests, screenshots and documentation |

Build from a clean checkout of the tested revision. Run these commands at the repository root.

```sh
git archive --format=zip --output=../pelchey-web-4.1.0.zip HEAD -- index.html about.html src styles vendor manifest.json sw.js favicon.svg Animated_favicon.svg banner.svg robots.txt sitemap.xml LICENSE THIRD_PARTY_NOTICES.md
git archive --format=zip --prefix=pelchey/ --output=../pelchey-source-4.1.0.zip HEAD
unzip -t ../pelchey-web-4.1.0.zip
unzip -t ../pelchey-source-4.1.0.zip
```

Extract the web package and serve its root over HTTP on localhost or HTTPS on a static host. Use the [README](../README.md) to run the browser checks. Compare the deployed page and scripts against the tested revision. Check the old and new service workers in the same browser profile, including an offline refresh after activation. Keep local credentials, browser profiles and hosting configuration out of both archives.
