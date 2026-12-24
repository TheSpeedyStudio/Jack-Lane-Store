# Jack Lane Convenience Store

A cross-platform iOS and Android shop app built with Expo, React Native and Supabase.

## Current foundation
- Modern green-and-white shop home screen
- Live catalogue loading from Supabase
- Product search and category filtering
- Add-to-basket controls and basket total
- Responsive layout for iPhone and Android

## Supabase setup
Create a local `.env` file using `.env.example` and add the Supabase **publishable** key:

```env
EXPO_PUBLIC_SUPABASE_URL=https://rcyrmrpeiypxtltxgofs.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

Never put a Supabase service-role or secret key in the mobile app or GitHub repository.

## Run with Expo
1. Install Node.js on a development computer.
2. Run `npm install`.
3. Run `npx expo start`.
4. Open Expo Go on your iPhone and scan the QR code.

## Next steps
Customer sign-in, persistent baskets, checkout and a protected store-admin area will be added next. The customer catalogue should only contain products appropriate for the intended customer age group and compliant with applicable laws.
