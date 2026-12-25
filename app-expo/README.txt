REPAROZA MOBILE APP - UPDATED BUILD

IMPORTANT FIXES
- Text fields now keep focus while typing. The previous Field component was recreated on every keystroke, causing the keyboard/input to lose focus.
- Bottom navigation has consistent icon containers, labels, and selected-state styling.
- Vertical scroll indicator is hidden inside the app; the phone preview is kept within the browser viewport.
- Email fields disable auto-capitalization and autocorrect.

RUN IN WINDOWS
1. Extract this ZIP into a normal folder.
2. For the first run, open the folder in VS Code and run: npm install
3. After that, you can double-click "Open REPAROZA Web.bat" to launch the browser preview. Keep its window open while using the preview.
4. Open http://localhost:8081 if the browser does not open automatically.

You do not need to type the commands every time after the first install. The .bat file starts the preview for you.

For an app that opens on the phone without VS Code or a terminal, create an Android APK once and install it on the phone. An APK build requires an Expo/EAS account and a successful build. The web preview and Android APK are separate outputs.

This is an HCI prototype. Booking and profile information are stored locally on the device/browser and are not connected to a real repair workshop or payment service.

CUSTOMER NAME AND TYPOGRAPHY UPDATE
- Full name is requested on both sign-in and account creation.
- Names are automatically formatted in title case (e.g. malaika arshad -> Malaika Arshad).
- The full customer name appears in the profile and booking receipt.
- Typography weights have been softened for improved readability while retaining heading hierarchy.

SCREEN COVERAGE IN THIS EXPO PROJECT
The app currently contains these 13 navigable views: Home, Login, Register, Phones,
Services, ServicesList, Booking, Receipt, Track, TrackResult, Dashboard, Profile, About.
This archive is the Expo app project. It does not contain a separate 10-page website project.


PROFILE / CONTACT / BOOKINGS UPDATE
- Profile summary now places the smaller initials avatar on the left and the customer's name and email to its right.
- The Profile screen now includes the Contact details from the supplied REPAROZA website (phone, email and location placeholder).
- Booking cards now group the booking reference/status, phone model, repair service and preferred date with clearer labels and spacing.
- Section headings use a two-tone navy and blue italic accent inspired by the supplied website heading treatment.
