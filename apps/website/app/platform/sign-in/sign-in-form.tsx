"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

export default function SignInForm(){
  const router = useRouter();
  const [show,setShow] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>){
    event.preventDefault();
    router.push("/platform/student");
  }
  return <form className="auth-form" onSubmit={submit}>
    <label>Institution code or portal address<span className="auth-input"><Building2/><input placeholder="e.g. AS1234 or portal.institution.edu" autoComplete="organization"/></span></label>
    <label>Email / ID<span className="auth-input"><Mail/><input placeholder="Enter your email or account ID" autoComplete="username"/></span></label>
    <label>Password<span className="auth-input"><LockKeyhole/><input type={show?"text":"password"} placeholder="Enter your password" autoComplete="current-password"/><button type="button" className="show-password" onClick={()=>setShow(!show)} aria-label={show?"Hide password":"Show password"}>{show?<EyeOff/>:<Eye/>}</button></span></label>
    <div className="auth-options"><label className="remember"><input type="checkbox"/> Remember me</label><a href="#support">Forgot password?</a></div>
    <p className="demo-signin-note">Demo access is enabled. Click Sign in to open the student dashboard.</p>
    <button className="auth-submit" type="submit">Sign in to A-set <span>→</span></button>
  </form>;
}

