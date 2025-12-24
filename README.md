Iran Calendar - Bootstrap + Electron + React

Instructions:

1) unzip and enter folder
2) npm install
   - postinstall copies sql-wasm.wasm to public/
   - if copy fails run:
     npx copyfiles node_modules/sql.js/dist/sql-wasm.wasm public/

3) Run dev:
   npm run dev
   (This starts Vite and then Electron)

Notes:
- To allow Calendarific/Aladhan online sync, you can set API keys in production or extend the code.
- DB file events.sqlite will be saved to Electron userData path.
