import {shouldLoadPublicTournament,startupBundle} from "./utils/public-load.js";

// Start the public data request while the app modules are downloading.
if(shouldLoadPublicTournament(window.location.hash)){
  const preferred=new URLSearchParams(window.location.search).get("tournament");
  startupBundle.load(preferred).catch(()=>{});
}
// Keep a visible recovery message if an entry module fails to load.
import("./main.jsx").catch(error => {
  console.error("Football UI startup failed:", error);
  const root = document.getElementById("root");
  const message = document.getElementById("boot-message");
  const retry = document.getElementById("boot-retry");
  if (root && message && retry) {
    message.textContent = "Không thể tải giao diện. Hãy tải lại trang; nếu vẫn lỗi, mở F12 → Console.";
    message.setAttribute("role", "alert");
    retry.hidden = false;
  }
});
