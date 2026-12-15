# US-STAR-CARDS cloud sharing setup

The sharing UI is added under **Cài đặt → Chia sẻ dữ liệu bằng đường link**.
It stores a snapshot in Supabase, moves embedded image/audio data URLs into the public
`shared-media` bucket, and creates an unlisted URL using a random UUID.

## 1. Configure Supabase

1. Create a Supabase project.
2. In SQL Editor, run `supabase/migrations/202612160001_shared_collections.sql`.
3. In Project Settings → API, copy the Project URL and the Publishable key
   (or legacy anon public key).
4. Edit `js/supabase-config.js` and replace the two placeholders:

```js
window.USSC_SUPABASE = {
  url: "https://YOUR_PROJECT_REF.supabase.co",
  anonKey: "YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY"
};
```

Only the public key belongs in this browser file. Never place the service_role key here.

## 2. Deploy the Edge Function

Install and authenticate the Supabase CLI, link this repository to the project, then run:

```sh
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
supabase functions deploy create-share --no-verify-jwt
```

The function uses the built-in `SUPABASE_URL` environment variable and the secret
`SUPABASE_SERVICE_ROLE_KEY`. The optional `SHARE_RATE_LIMIT_SALT` can be set to a
random private value. The endpoint is intentionally callable without a user account;
it applies a basic limit of 10 creations per IP hash per hour. Review usage and Storage
quotas in Supabase after launch.

## 3. Publish the site

Commit the configured `js/supabase-config.js` only with the public Publishable/anon key.
Push the feature branch or merge the pull request into `main`, then wait for GitHub Pages.

## 4. Verify

- Open the site and go to **Cài đặt**.
- Click **Tạo link chia sẻ**.
- Open the generated URL in a private window or a different browser.
- Confirm the read-only preview loads, then test **Sao chép vào thư viện của tôi**.
- The copy action currently replaces the recipient browser's existing local collection
  after an explicit confirmation. Export their current library first if it contains data
  they want to keep.

## Important behavior and limits

- Share links are unlisted, not password-protected: anyone who has the URL can view it.
- Revocation/owner management is not part of this first implementation.
- Images/audio embedded as supported Base64 data URLs are uploaded to the public bucket.
  Supported MIME types are listed in the SQL migration and Edge Function.
- The public media bucket means uploaded files can be opened by anyone with their file URL.
- The Edge Function enforces request and per-file size limits; Supabase project quotas still apply.
- Test on a separate browser before sharing a large collection.
