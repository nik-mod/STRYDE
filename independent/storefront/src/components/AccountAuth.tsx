"use client";
import { useEffect, useRef, useState } from "react";
import { commerceRequest } from "./Commerce";
import { Arrow } from "./Information";
import { ShopIcon } from "./ShopUI";
import styles from "./AccountAuth.module.css";
const googleMessages: Record<string, string> = {
 cancelled: "Google sign-in was cancelled. You can try again whenever you’re ready.",
 expired: "That Google sign-in attempt has expired. Start again to continue.",
 existing: "This email already has a STRYDE account. Sign in with your password to access it.",
 unavailable: "Google sign-in is temporarily unavailable. You can still use email.",
};

export function AccountAuth({ redirectTo = "/account", googleStatus }: { redirectTo?: string; googleStatus?: string }) {
 const [mode, setMode] = useState<"login" | "register">("login"), [message, setMessage] = useState(googleStatus && Object.hasOwn(googleMessages, googleStatus) ? googleMessages[googleStatus] : ""), [errors, setErrors] = useState<Record<string,string>>({}), [busy, setBusy] = useState(false), [show, setShow] = useState(false);
 const [googleBusy, setGoogleBusy] = useState(false);
 const alert = useRef<HTMLParagraphElement>(null);
 useEffect(() => { if (message) alert.current?.focus(); }, [message]);
 async function submit(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault(); if (busy || googleBusy) return; const form = event.currentTarget, data = new FormData(form), value = Object.fromEntries(data) as Record<string,string>, invalid:Record<string,string> = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email?.trim() || "")) invalid.email = "Enter a valid email address.";
  if (!value.password) invalid.password = "Enter your password.";
  else if (mode === "register" && value.password.length < 8) invalid.password = "Use at least 8 characters.";
  if (mode === "register") for (const name of ["first_name", "last_name"]) if (!value[name]?.trim()) invalid[name] = `Enter your ${name === "first_name" ? "first" : "last"} name.`;
  setErrors(invalid); setMessage(""); if (Object.keys(invalid).length) { form.querySelector<HTMLInputElement>(`[name="${Object.keys(invalid)[0]}"]`)?.focus(); return; }
  setBusy(true);
  try { await commerceRequest(mode === "login" ? "/auth/login" : "/auth/register", { email: value.email.trim(), password: value.password, ...(mode === "register" ? { first_name: value.first_name.trim(), last_name: value.last_name.trim() } : {}) }); window.location.href = redirectTo.startsWith("/account") ? redirectTo : "/account"; } catch (error) { setMessage((error as Error).message); setBusy(false); }
 }
 function field(name:string,label:string,type="text",autoComplete?:string) { return <label className={name === "email" || name === "password" ? "shop-wide" : undefined}>{label}<div className={name === "password" ? "password-control" : undefined}><input type={name === "password" && show ? "text" : type} name={name} autoComplete={autoComplete} required maxLength={name === "email" ? 254 : name === "password" ? 200 : 100} aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `auth-${name}-error` : undefined} disabled={busy || googleBusy}/>{name === "password" && <button type="button" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} onClick={() => setShow(!show)}><ShopIcon name="eye" size={19}/><span>{show ? "Hide" : "Show"}</span></button>}</div>{errors[name] && <span className="shop-error-text" id={`auth-${name}-error`}>{errors[name]}</span>}</label>; }
 async function continueWithGoogle() {
  if (busy || googleBusy) return;
  setMessage("");
  setGoogleBusy(true);
  try {
   const { url } = await commerceRequest<{ url: string }>("/auth/google/start", { next: redirectTo });
   window.location.assign(url);
  } catch (error) {
   setMessage(error instanceof Error ? error.message : googleMessages.unavailable);
   setGoogleBusy(false);
  }
 }

 const creating = mode === "register";
 return (
  <section className={styles.spread} data-mode={mode} aria-label="Your STRYDE account">
   <aside className={styles.campaign}>
    <div className={styles.campaignTop}>
     <span>NIKE AIR MAX PLUS</span>
     <a className={styles.collectionLink} href="/collections/all">Explore the collection <span><Arrow /></span></a>
    </div>
    <div className={styles.stage}>
     <span className={styles.backdropType} aria-hidden="true">AIR</span>
     <div className={styles.halo} aria-hidden="true" />
     <div className={styles.light} aria-hidden="true" />
     <div className={styles.shoe} aria-hidden="true">
      <span className={styles.shoeShadow} />
      <img src="/assets/hero-product-desktop.webp" alt="" width="635" height="301" />
     </div>
    </div>
    <p className={styles.campaignLine}>Beyond<br /><em>ordinary.</em></p>
   </aside>
   <div className={styles.access}>
    <div className={styles.tabs} role="group" aria-label="Account access" data-mode={mode}>
     {(["login", "register"] as const).map(item => (
      <button key={item} type="button" disabled={busy || googleBusy} aria-pressed={mode === item}
       onClick={() => { setMode(item); setMessage(""); setErrors({}); setShow(false); }}>
       {item === "login" ? "Sign in" : "Create account"}
      </button>
     ))}
    </div>
    <div key={mode} className={styles.heading}>
     <h1>{creating ? "Make it yours." : "Welcome back."}</h1>
     <p>{creating ? "Save the pairs you love and keep track of every order." : "Sign in to see your saved pairs, orders and delivery details."}</p>
    </div>
    <button className={styles.google} type="button" disabled={busy || googleBusy} onClick={continueWithGoogle}>
     <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.7-.4-4H24v7.6h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.8Z"/>
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.7l-6.6-5c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8V33A20 20 0 0 0 24 44Z"/>
      <path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.8a20 20 0 0 0 0 18l6.8-5.2Z"/>
      <path fill="#EA4335" d="M24 11.8c3 0 5.7 1 7.8 3l5.8-5.8A19 19 0 0 0 24 4 20 20 0 0 0 5.8 15l6.8 5.2c1.6-4.8 6.1-8.4 11.4-8.4Z"/>
     </svg>
     {googleBusy ? "Connecting to Google…" : "Continue with Google"}
    </button>
    {message && <p ref={alert} tabIndex={-1} className={styles.error} role="alert">{message}</p>}
    <div className={styles.divider}>or use email</div>
    <form className={`shop-form ${styles.form}`} noValidate onSubmit={submit} aria-busy={busy}>
     <div className="shop-field-grid">
      {creating && <>{field("first_name", "First name", "text", "given-name")}{field("last_name", "Last name", "text", "family-name")}</>}
      {field("email", "Email address", "email", "email")}
      {field("password", "Password", "password", creating ? "new-password" : "current-password")}
     </div>
     {creating && <p className={styles.privacy}>Use at least 8 characters. Read our <a href="/policies/privacy">privacy policy</a>.</p>}
     <button type="submit" disabled={busy || googleBusy} className={`shop-button ${styles.submit}`}>
      {busy ? "Please wait…" : creating ? "Create account" : "Sign in"}<Arrow />
     </button>
     {!creating && <a className={styles.recovery} href="/account/forgot-password">Forgot your password?</a>}
    </form>
   </div>
  </section>
 );
}
export function LogoutButton() {
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 return <div className="account-signout"><button type="button" className="shop-text-button" disabled={busy} onClick={async()=>{setBusy(true);setMessage("");try{await commerceRequest("/auth/logout",{});window.location.href="/account";}catch{setMessage("Sign out didn’t complete. Please try again.");setBusy(false);}}}>{busy ? "Signing out…" : "Sign out"}<Arrow/></button>{message && <p role="alert" className="shop-error-text">{message}</p>}</div>;
}

