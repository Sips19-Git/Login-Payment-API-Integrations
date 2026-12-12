const supabaseUrl = "https://zukjpnbvhfhsclntrxxj.supabase.co";
const supabaseKey = "sb_publishable_o9wMukorRX8TzVzwe4R75w_AxMnDY44";

// Chooses where to keep the login, based on the "Remember me" choice.
// localStorage = survives closing the browser
// sessionStorage = cleared when the tab/browser is closed
const rememberStorage = {
    getItem: (key) => localStorage.getItem(key) ?? sessionStorage.getItem(key),

    setItem: (key, value) => {
        const remember = localStorage.getItem("rememberMe") !== "false";
        if (remember) {
            localStorage.setItem(key, value);
            sessionStorage.removeItem(key);
        } else {
            sessionStorage.setItem(key, value);
            localStorage.removeItem(key);
        }
    },

    removeItem: (key) => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
    }
};

window.supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey, {
    auth: { storage: rememberStorage }
});