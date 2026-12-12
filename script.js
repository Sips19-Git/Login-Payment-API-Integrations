
 // =====================================================
 // script.js
 // Supabase Authentication + PayFast Payments
 //
 // Requires supabaseClient.js to load first.
 // =====================================================

const db = window.supabaseClient;


// =====================================================
// CHECK SUPABASE CONNECTION
// =====================================================

if (!db) {
    console.error(
        "Supabase client is missing. Check that supabaseClient.js loads before script.js."
    );
}


// =====================================================
// HELPERS
// =====================================================

function clearErrors() {
    document.querySelectorAll(".error").forEach((element) => {
        element.textContent = "";
    });
}

function showError(id, message) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = message;
    }
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


// =====================================================
// REGISTER
// Supabase Auth + profiles table (via database trigger)
// =====================================================

async function validateRegister(event) {

    event.preventDefault();
    clearErrors();

    if (!db) {
        alert("Supabase is not connected.");
        return;
    }

    const name = document.getElementById("name").value.trim();
    const lastName = document.getElementById("last-name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const phoneNumber = document.getElementById("phone-number").value.trim();

    let isValid = true;

    if (name === "") {
        showError("name-error", "Please enter your name.");
        isValid = false;
    }

    if (lastName === "") {
        showError("last-name-error", "Please enter your last name.");
        isValid = false;
    }

    if (email === "") {
        showError("email-error", "Please enter your email address.");
        isValid = false;
    } else if (!emailPattern.test(email)) {
        showError("email-error", "Please enter a valid email address.");
        isValid = false;
    }

    if (password === "") {
        showError("password-error", "Please enter a password.");
        isValid = false;
    } else if (password.length < 8) {
        showError("password-error", "Password must contain at least 8 characters.");
        isValid = false;
    }

    const phonePattern = /^(\+27|0)[0-9]{9}$/;

    if (phoneNumber === "") {
        showError("phone-error", "Please enter your phone number.");
        isValid = false;
    } else if (!phonePattern.test(phoneNumber)) {
        showError("phone-error", "Please enter a valid South African phone number.");
        isValid = false;
    }

    if (!isValid) return;

    try {

        const { data, error } = await db.auth.signUp({

            email: email,
            password: password,

            options: {
                data: {
                    first_name: name,
                    last_name: lastName,
                    phone_number: phoneNumber
                }
            }

        });

        console.log("Registration result:", data, error);

        if (error) {
            showError("email-error", error.message);
            return;
        }

        alert("Registration successful! You can now log in.");

        window.location.href = "login.html";

    } catch (error) {

        console.error("Registration error:", error);
        alert(error.message);

    }
}


// =====================================================
// LOGIN
// Supabase Auth using email and password
// =====================================================

async function validateLogin(event) {

    event.preventDefault();
    clearErrors();

    if (!db) {
        alert("Supabase is not connected.");
        return;
    }

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    let isValid = true;

    if (!emailPattern.test(email)) {
        showError("email-error", "Please enter a valid email address.");
        isValid = false;
    }

    if (password.length < 8) {
        showError("password-error", "Password must contain at least 8 characters.");
        isValid = false;
    }

    if (!isValid) return;

    // Remember the checkbox choice.
    const rememberCheckbox = document.getElementById("remember-me");

    const rememberMe = rememberCheckbox
        ? rememberCheckbox.checked
        : false;

    localStorage.setItem(
        "rememberMe",
        rememberMe ? "true" : "false"
    );

    try {

        const { data, error } = await db.auth.signInWithPassword({
            email: email,
            password: password
        });

        console.log("Login result:", data, error);

        if (error) {
            showError("password-error", error.message);
            return;
        }

        window.location.href = "index.html";

    } catch (error) {

        console.error("Login error:", error);
        alert(error.message);

    }
}


// =====================================================
// LOGOUT
// =====================================================

async function logoutUser() {

    if (!db) {
        alert("Supabase is not connected.");
        return;
    }

    try {

        const { error } = await db.auth.signOut();

        if (error) {
            alert(error.message);
            return;
        }

        window.location.href = "login.html";

    } catch (error) {

        console.error("Logout error:", error);
        alert(error.message);

    }
}


// =====================================================
// RESET PASSWORD
// Sends a password reset email
// =====================================================

async function validateReset(event) {

    event.preventDefault();
    clearErrors();

    if (!db) {
        alert("Supabase is not connected.");
        return;
    }

    const email = document.getElementById("email").value.trim();

    if (!emailPattern.test(email)) {
        showError("email-error", "Please enter a valid email address.");
        return;
    }

    try {

        const { error } = await db.auth.resetPasswordForEmail(email, {

            redirectTo: window.location.origin + "/update-password.html"

        });

        if (error) {
            showError("email-error", error.message);
            return;
        }

        alert("If that email is registered, a reset link has been sent.");

    } catch (error) {

        console.error("Password reset error:", error);
        showError("email-error", error.message);

    }
}


// =====================================================
// PAYFAST PAYMENT
// Handles payment form submission
// =====================================================

async function handlePayment(event) {

    event.preventDefault();
    clearErrors();

    if (!db) {
        alert("Supabase is not connected.");
        return;
    }

    const amountInput = document.getElementById("amount");
    const button = document.getElementById("pay-button");

    if (!amountInput || !button) {
        console.error("Payment form elements are missing.");
        return;
    }

    const amount = Number(amountInput.value);

    if (!Number.isFinite(amount) || amount <= 0) {
        showError("amount-error", "Please enter a valid payment amount.");
        return;
    }

    button.disabled = true;
    button.textContent = "Redirecting to PayFast...";

    try {

        await startPayFastPayment(amount);

    } catch (error) {

        console.error("Payment error:", error);

        alert("Payment error: " + error.message);

        button.disabled = false;
        button.textContent = "Pay Now";

    }
}


// =====================================================
// START PAYFAST PAYMENT
// Calls the Supabase Edge Function
// =====================================================

async function startPayFastPayment(amount) {

    // 1. Check whether the customer is logged in.

    const {
        data: sessionData,
        error: sessionError
    } = await db.auth.getSession();

    if (sessionError) {
        throw sessionError;
    }

    if (!sessionData.session) {
        throw new Error("Please log in before making a payment.");
    }


    // 2. Call the Supabase Edge Function.

    const {
        data,
        error
    } = await db.functions.invoke(

        "initialize-payfast",

        {
            body: {
                amount: amount
            }
        }

    );


    // 3. Check for errors returned by Supabase.

    if (error) {

        let details = error.message;

        if (error.context instanceof Response) {
            details = await error.context.clone().text();
        }

        throw new Error(details);

    }


    // 4. Check whether PayFast checkout details were returned.

    if (!data || !data.payment_url || !data.fields) {
        throw new Error("PayFast checkout details were not returned.");
    }


    // 5. Create a form to submit the payment to PayFast.

    const paymentForm = document.createElement("form");

    paymentForm.method = "POST";
    paymentForm.action = data.payment_url;


    // 6. Add the PayFast fields.

    Object.entries(data.fields).forEach(([name, value]) => {

        const input = document.createElement("input");

        input.type = "hidden";
        input.name = name;
        input.value = value;

        paymentForm.appendChild(input);

    });


    // 7. Add the form to the page.

    document.body.appendChild(paymentForm);


    // 8. Redirect the customer to PayFast.

    paymentForm.submit();

}


// =====================================================
// PROTECT PAYMENT PAGE
// Redirects users who are not logged in
// =====================================================

async function protectPaymentPage() {

    const paymentForm = document.getElementById("pay-form");

    // Only execute this on the payment page.

    if (!paymentForm) return;

    if (!db) {
        window.location.href = "login.html";
        return;
    }

    try {

        const { data, error } = await db.auth.getSession();

        if (error || !data.session) {
            window.location.href = "login.html";
        }

    } catch (error) {

        console.error("Payment page authentication error:", error);

        window.location.href = "login.html";

    }

}


// =====================================================
// GOOGLE SIGN-IN
// Supabase Google OAuth
// =====================================================

async function googleSignIn() {

    if (!db) {
        alert("Supabase is not connected.");
        return;
    }

    try {

        const { data, error } = await db.auth.signInWithOAuth({

            provider: "google",

            options: {

                redirectTo: window.location.origin + "/index.html"

            }

        });

        if (error) {
            throw error;
        }

    } catch (error) {

        console.error("Google Sign-In Error:", error);

        alert("Google Sign-In failed: " + error.message);

    }

}


// =====================================================
// CONNECT ALL FORMS AND BUTTONS
// =====================================================

document.addEventListener("DOMContentLoaded", function () {


    // REGISTER FORM

    const registerForm = document.querySelector(".Register-form form");

    if (registerForm) {
        registerForm.addEventListener("submit", validateRegister);
    }


    // LOGIN FORM

    const loginForm = document.querySelector(".Login-form form");

    if (loginForm) {
        loginForm.addEventListener("submit", validateLogin);
    }


    // RESET PASSWORD FORM

    const resetForm = document.querySelector(".Reset-form form");

    if (resetForm) {
        resetForm.addEventListener("submit", validateReset);
    }


    // PAYMENT FORM

    const paymentForm = document.getElementById("pay-form");

    if (paymentForm) {
        paymentForm.addEventListener("submit", handlePayment);
    }


    // GOOGLE SIGN-IN BUTTON

    const googleButton = document.getElementById("google-signin");

    if (googleButton) {

        googleButton.addEventListener("click", googleSignIn);

    }


    // PROTECT PAYMENT PAGE

    protectPaymentPage();

});
