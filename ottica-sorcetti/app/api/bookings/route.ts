import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";



type BookingPayload = {
  turnstileToken?: string;
  p_first_name?: string;
  p_last_name?: string;
  p_phone?: string;
  p_email?: string;
  p_service_name?: string;
  p_staff_name?: string;
  p_starts_at?: string;
};

export async function POST(request: NextRequest) {
  try {
    const secret = process.env.TURNSTILE_SECRET_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!secret || !supabaseUrl || !supabaseKey) {
      console.error("Configurazione server incompleta per prenotazioni.");
      return NextResponse.json(
        { error: "Servizio momentaneamente non disponibile." },
        { status: 500 }
      );
    }

    const body = (await request.json()) as BookingPayload;
    const {
      turnstileToken,
      p_first_name,
      p_last_name,
      p_phone,
      p_email,
      p_service_name,
      p_staff_name,
      p_starts_at,
    } = body;

    if (
      typeof turnstileToken !== "string" || !turnstileToken ||
      typeof p_first_name !== "string" || !p_first_name.trim() || p_first_name.length > 100 ||
      typeof p_last_name !== "string" || !p_last_name.trim() || p_last_name.length > 100 ||
      typeof p_phone !== "string" || !p_phone.trim() || p_phone.length > 40 ||
      typeof p_email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p_email) || p_email.length > 254 ||
      typeof p_service_name !== "string" || !p_service_name.trim() || p_service_name.length > 150 ||
      typeof p_staff_name !== "string" || !p_staff_name.trim() || p_staff_name.length > 150 ||
      typeof p_starts_at !== "string" || Number.isNaN(Date.parse(p_starts_at))
    ) {
      return NextResponse.json({ error: "Dati della prenotazione non validi." }, { status: 400 });
    }

    const verificationBody = new URLSearchParams();
    verificationBody.set("secret", secret);
    verificationBody.set("response", turnstileToken);
    const remoteIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (remoteIp) verificationBody.set("remoteip", remoteIp);

    const verificationResponse = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body: verificationBody, cache: "no-store" }
    );

    if (!verificationResponse.ok) {
      return NextResponse.json({ error: "Verifica di sicurezza non disponibile. Riprova." }, { status: 503 });
    }

    const verification = (await verificationResponse.json()) as {
      success?: boolean;
      hostname?: string;
      action?: string;
    };

    const allowedHostnames =
      process.env.NODE_ENV === "development"
        ? ["tommaso-sswu.onrender.com", "localhost", "127.0.0.1"]
        : ["tommaso-sswu.onrender.com"];

    if (
      verification.success !== true ||
      !verification.hostname ||
      !allowedHostnames.includes(verification.hostname) ||
      verification.action !== "booking"
    ) {
      return NextResponse.json({ error: "Verifica di sicurezza non superata. Riprova." }, { status: 403 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await supabase.rpc("create_booking", {
      p_first_name: p_first_name.trim(),
      p_last_name: p_last_name.trim(),
      p_phone: p_phone.trim(),
      p_email: p_email.trim(),
      p_service_name: p_service_name,
      p_staff_name: p_staff_name,
      p_starts_at,
    });

    if (error) {
      console.error("Errore Supabase create_booking:", error.message);
      return NextResponse.json(
        { error: "Non è stato possibile registrare la prenotazione. Controlla i dati o scegli un altro orario." },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, bookingId: data });
  } catch (error) {
    console.error("Errore API prenotazioni:", error);
    return NextResponse.json({ error: "Errore imprevisto. Riprova." }, { status: 500 });
  }
}
