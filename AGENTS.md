<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep demo wallet accounting in a shared pure module so multi-fare charges, emergency credit, and debt repayment use the same tested rules.
- Tap & Go currently validates by screen touch in the demo; never present this as connected NFC or a verified bank payment.
- Passenger onboarding is a client-only demo; store only a completion marker locally, never the entered phone, to recognize returning browsers without claiming real registration.
- Demo payment preview states must not mutate wallet accounting; real demo fare charges continue through the shared wallet module.
- Keep router/start/server/styles entry files only under src/; duplicate copies at the project root break the published build (page loads blank).
