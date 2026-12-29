
"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "../utils/supabase";

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
      theme?: "light" | "dark" | "auto";
      action?: string;
    }
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const monthNames = [
  "Gennaio", "Febbraio", "Marzo", "Aprile",
  "Maggio", "Giugno", "Luglio", "Agosto",
  "Settembre", "Ottobre", "Novembre", "Dicembre",
];

const weekdays = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

const mondayTimes = ["16:30", "17:30", "18:30"];

const otherTimes = [
  "11:00", "11:30", "12:00", "16:30", "17:30", "18:30",
];

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(dateString: string, amount: number) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + amount);
  return formatDate(date);
}

function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function getWeekday(dateString: string) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day).getDay();
}

function changeMonth(monthString: string, amount: number) {
  const [year, month] = monthString.split("-").map(Number);
  const date = new Date(year, month - 1 + amount, 1);

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}`;
}

function getTimesForDate(dateString: string) {
  const weekday = getWeekday(dateString);

  if (weekday === 1) return mondayTimes;
  if (weekday >= 2 && weekday <= 6) return otherTimes;

  return [];
}

function displayDate(dateString: string) {
  if (!dateString) return "";

  const [year, month, day] = dateString.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function Home() {
  const [services, setServices] = useState<
    { name: string; description: string; staff: string[] }[]
  >([]);

  const [connectionStatus, setConnectionStatus] = useState(
    "Verifica connessione..."
  );

  const [staffAvailability, setStaffAvailability] = useState<any[]>([]);
  const [unavailableTimes, setUnavailableTimes] = useState<string[]>([]);
  const [closedDates, setClosedDates] = useState<string[]>([]);
  const [staffAbsentDates, setStaffAbsentDates] = useState<string[]>([]);

  const [step, setStep] = useState(1);

  const [selectedService, setSelectedService] = useState("");
  const [selectedStaff, setSelectedStaff] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedStaffAbsent, setSelectedStaffAbsent] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const [todayDate, setTodayDate] = useState("");
  const [visibleMonth, setVisibleMonth] = useState("2026-12");
  const [minimumBookingTime, setMinimumBookingTime] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [showTurnstile, setShowTurnstile] = useState(false);
  const [turnstileReady, setTurnstileReady] = useState(false);
  const [turnstileError, setTurnstileError] = useState(false);
  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-turnstile-script="true"]'
    );

    if (window.turnstile) {
      setTurnstileReady(true);
      return;
    }

    if (existingScript) {
      existingScript.addEventListener("load", () => setTurnstileReady(true), { once: true });
      existingScript.addEventListener("error", () => setTurnstileError(true), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.dataset.turnstileScript = "true";
    script.onload = () => setTurnstileReady(true);
    script.onerror = () => setTurnstileError(true);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (step !== 4 || !showTurnstile || !turnstileReady || !turnstileSiteKey || !window.turnstile) return;
    if (!turnstileContainerRef.current || turnstileWidgetIdRef.current) return;

    const widgetId = window.turnstile.render(
      turnstileContainerRef.current,
      {
        sitekey: turnstileSiteKey,
        action: "booking",
        theme: "light",
        callback: (token: string) => {
          setTurnstileToken(token);
          setTurnstileError(false);
          void confirmBooking(token);
        },
        "expired-callback": () => setTurnstileToken(""),
        "error-callback": () => {
          setTurnstileToken("");
          setTurnstileError(true);
        },
      }
    );
    turnstileWidgetIdRef.current = widgetId;

    return () => {
      if (window.turnstile) window.turnstile.remove(widgetId);
      if (turnstileWidgetIdRef.current === widgetId) {
        turnstileWidgetIdRef.current = null;
      }
      setTurnstileToken("");
    };
  }, [step, showTurnstile, turnstileReady, turnstileSiteKey]);

  useEffect(() => {
    async function loadServices() {
      setConnectionStatus("Caricamento servizi...");

      try {
        const timeout = new Promise((_, reject) =>
          setTimeout(
            () => reject(new Error("Tempo scaduto: Supabase non risponde")),
            15000
          )
        );

        const request = supabase
          .from("services")
          .select(`
            name,
            description,
            staff_services (
              staff (
                name
              )
            )
          `)
          .eq("is_active", true);

        const { data, error } = await Promise.race([
          request,
          timeout,
        ]) as any;

        if (error) {
          console.error("Errore Supabase:", error);
          setConnectionStatus(`Errore Supabase: ${error.message}`);
          return;
        }

        const loadedServices = (data ?? []).map((item: any) => ({
          name: item.name,
          description: item.description ?? "",
          staff: (item.staff_services ?? [])
            .map((link: any) => link.staff?.name)
            .filter(Boolean),
        }));

        setServices(loadedServices);

        console.log("Servizi e collaboratori caricati:", loadedServices);

        setConnectionStatus(
          loadedServices.length > 0
            ? `Collegamento riuscito: ${loadedServices.length} servizi trovati`
            : "Nessun servizio attivo trovato"
        );
      } catch (error: any) {
        console.error("Errore caricamento servizi:", error);

        setConnectionStatus(
          `Errore di connessione: ${error.message || "Errore sconosciuto"}`
        );
      }
    }

    loadServices();
  }, []);

  useEffect(() => {
    async function loadStaffAvailability() {
      const { data, error } = await supabase
        .from("staff_availability")
        .select(`
          weekday,
          start_time,
          end_time,
          staff (
            name
          )
        `)
        .eq("is_active", true);

      if (error) {
        console.error("Errore disponibilità:", error.message);
        return;
      }

      const loadedAvailability = (data ?? []).map((item: any) => ({
        weekday: item.weekday,
        start_time: item.start_time,
        end_time: item.end_time,
        staffName: item.staff?.name,
      }));

      setStaffAvailability(loadedAvailability);

      console.log("Disponibilità caricate:", loadedAvailability);
    }

    loadStaffAvailability();
  }, []);

  useEffect(() => {
    const now = new Date();

    setTodayDate(formatDate(now));
    setVisibleMonth(formatDate(now).slice(0, 7));
    setMinimumBookingTime(now.getTime() + 24 * 60 * 60 * 1000);
  }, []);

  useEffect(() => {
    async function loadClosedDates() {
      const [year, month] = visibleMonth.split("-").map(Number);

      const lastDay = new Date(year, month, 0).getDate();

      const startDate = `${visibleMonth}-01`;
      const endDate = `${visibleMonth}-${String(lastDay).padStart(2, "0")}`;

      const { data, error } = await supabase.rpc(
        "get_store_closed_dates",
        {
          p_start_date: startDate,
          p_end_date: endDate,
        }
      );

      if (error) {
        console.error("Errore caricamento chiusure:", error.message);
        return;
      }

      setClosedDates(
        (data ?? []).map((item: any) => item.closed_date)
      );
    }

    loadClosedDates();
  }, [visibleMonth]);

  useEffect(() => {
    async function loadStaffAbsentDates() {
      if (!selectedStaff) {
        setStaffAbsentDates([]);
        return;
      }

      const [year, month] = visibleMonth.split("-").map(Number);
      const lastDay = new Date(year, month, 0).getDate();

      const startDate = `${visibleMonth}-01`;
      const endDate = `${visibleMonth}-${String(lastDay).padStart(2, "0")}`;

      const { data, error } = await supabase.rpc(
        "get_staff_absent_dates",
        {
          p_staff_name: selectedStaff,
          p_start_date: startDate,
          p_end_date: endDate,
        }
      );

      if (error) {
        console.error("Errore caricamento assenze:", error.message);
        return;
      }

      setStaffAbsentDates(
        (data ?? []).map((item: any) => item.absent_date)
      );
    }

    loadStaffAbsentDates();
  }, [visibleMonth, selectedStaff]);

  const service = services.find(
    (item) => item.name === selectedService
  );

  const minDate = todayDate ? addDays(todayDate, 1) : "";
  const maxDate = todayDate ? addDays(todayDate, 90) : "";

  const [year, month] = visibleMonth.split("-").map(Number);

  const firstDay = new Date(year, month - 1, 1).getDay();
  const startingDay = (firstDay + 6) % 7;
  const totalDays = daysInMonth(year, month);

  const calendarDays = [
    ...Array(startingDay).fill(null),
    ...Array.from({ length: totalDays }, (_, index) => index + 1),
  ];

  const firstMonth = minDate.slice(0, 7);
  const lastMonth = maxDate.slice(0, 7);

  function isTimeAvailable(dateString: string, time: string) {
    if (minimumBookingTime === null) return false;

    const [hour, minute] = time.split(":").map(Number);
    const [y, m, d] = dateString.split("-").map(Number);
    const appointment = new Date(y, m - 1, d, hour, minute);

    return appointment.getTime() >= minimumBookingTime;
  }

  function getAvailableTimes(dateString: string) {
    if (!selectedStaff) return [];

    const weekday = getWeekday(dateString);

    return getTimesForDate(dateString).filter((time) => {
      const hasAvailability = staffAvailability.some((item: any) => {
        return (
          item.staffName === selectedStaff &&
          item.weekday === weekday &&
          time >= item.start_time.slice(0, 5) &&
          time <= item.end_time.slice(0, 5)
        );
      });

      const isNotOccupied =
        dateString !== selectedDate || !unavailableTimes.includes(time);

      return (
        hasAvailability &&
        isTimeAvailable(dateString, time) &&
        isNotOccupied
      );
    });
  }

  function isDateAvailable(dateString: string) {
    return (
      !!todayDate &&
      dateString >= minDate &&
      dateString <= maxDate &&
      !closedDates.includes(dateString) &&
      !staffAbsentDates.includes(dateString) &&
      getAvailableTimes(dateString).length > 0
    );
  }

  function chooseService(name: string) {
    setSelectedService(name);
    setSelectedStaff("");
    setSelectedStaffAbsent(false);
    setSelectedDate("");
    setSelectedTime("");
  }

  function selectStaff(person: string) {
    setSelectedStaff(person);
    setSelectedStaffAbsent(false);
    setSelectedDate("");
    setSelectedTime("");
  }

  async function selectDate(day: number) {
    const dateString =
      `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

    if (!isDateAvailable(dateString)) return;
    if (!selectedStaff || !selectedService) return;

    setSelectedDate(dateString);
    setSelectedTime("");
    setUnavailableTimes([]);
    setSelectedStaffAbsent(false);

    const { data: absenceData, error: absenceError } =
      await supabase.rpc("is_staff_absent", {
        p_staff_name: selectedStaff,
        p_date: dateString,
      });

    if (absenceError) {
      console.error("Errore controllo assenze:", absenceError.message);
      return;
    }

    if (absenceData === true) {
      setSelectedStaffAbsent(true);
      return;
    }

    const { data: unavailableData, error: unavailableError } =
      await supabase.rpc("get_unavailable_times", {
        p_staff_name: selectedStaff,
        p_service_name: selectedService,
        p_date: dateString,
      });

    if (unavailableError) {
      console.error("Errore controllo orari occupati:", unavailableError.message);
      return;
    }

    const times = (unavailableData ?? []).map(
      (item: any) => item.start_time.slice(0, 5)
    );

    setUnavailableTimes(times);
  }

  function canContinue() {
    if (step === 1) {
      return !!selectedService && !!selectedStaff;
    }

    if (step === 2) {
      return !!selectedDate && !!selectedTime;
    }

    if (step === 3) {
      return (
        firstName.trim().length > 0 &&
        lastName.trim().length > 0 &&
        phone.trim().length > 0 &&
        email.trim().length > 0 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      );
    }

    return true;
  }

  function goNext() {
    if (canContinue()) {
      setStep((current) => Math.min(current + 1, 4));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function goBack() {
    setShowTurnstile(false);
    setStep((current) => Math.max(current - 1, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function confirmBooking(verifiedToken?: string) {
    if (isSubmitting) return;

    if (!privacyAccepted) {
      window.alert("Prima di procedere, prendi visione dell'informativa Privacy.");
      return;
    }

    if (
      !selectedService ||
      !selectedStaff ||
      !selectedDate ||
      !selectedTime ||
      !firstName.trim() ||
      !lastName.trim() ||
      !phone.trim() ||
      !email.trim()
    ) {
      window.alert("Controlla che tutti i dati siano compilati.");
      return;
    }

    const startsAt = new Date(
      `${selectedDate}T${selectedTime}:00`
    );

    if (Number.isNaN(startsAt.getTime())) {
      window.alert("Data o orario non validi.");
      return;
    }

    const tokenToUse = verifiedToken || turnstileToken;

    if (!tokenToUse) {
      setShowTurnstile(true);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turnstileToken: tokenToUse,
          p_first_name: firstName.trim(),
          p_last_name: lastName.trim(),
          p_phone: phone.trim(),
          p_email: email.trim(),
          p_service_name: selectedService,
          p_staff_name: selectedStaff,
          p_starts_at: startsAt.toISOString(),
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        console.error("Errore prenotazione:", result);
        setTurnstileToken("");
        if (turnstileWidgetIdRef.current && window.turnstile) {
          window.turnstile.reset(turnstileWidgetIdRef.current);
        }
        window.alert(
          result.error || "Non è stato possibile registrare la prenotazione. Riprova."
        );
        return;
      }

      console.log("Prenotazione registrata:", result.bookingId);

      setConfirmed(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Errore imprevisto:", error);
      window.alert("Si è verificato un errore. Riprova.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const stepTitles = [
    "Servizio e collaboratore",
    "Data e orario",
    "I tuoi dati",
    "Riepilogo",
  ];

  if (confirmed) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-sky-50 via-white to-blue-100 px-5 py-12 text-slate-900">
        <div className="w-full max-w-lg rounded-3xl border border-sky-100 bg-white/90 p-8 text-center shadow-xl shadow-sky-100/60 backdrop-blur">

          <img
            src="/logo_ottica_sorcetti.png"
            alt="Ottica Sorcetti"
            className="mx-auto mb-6 h-auto w-48 max-w-full object-contain"
          />

          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-sky-800 text-3xl text-white shadow-lg shadow-sky-200">
            ✓
          </div>

          <h1 className="mt-6 text-3xl font-light text-slate-900">
            Prenotazione completata!
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-slate-500">
            La tua prenotazione è stata registrata correttamente. Ti aspettiamo in negozio!
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-8 w-full rounded-xl bg-sky-800 px-6 py-4 text-sm font-medium text-white shadow-md shadow-sky-200 transition hover:bg-sky-900"
          >
            Torna all'inizio
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full bg-gradient-to-b from-sky-50 via-white to-blue-50 px-2 py-3 text-slate-900 sm:px-4 sm:py-5">
      <div className="mx-auto w-full max-w-3xl rounded-2xl border border-sky-100 bg-white/90 p-3 shadow-lg shadow-sky-100/40 sm:p-6">

        <header className="mb-10 text-center">

          <img
            src="/logo_ottica_sorcetti.png"
            alt="Ottica Sorcetti"
            className="mx-auto mb-6 h-auto w-52 max-w-full object-contain sm:w-64"
          />

          <div className="mx-auto mb-6 h-px w-16 bg-sky-300" />

          <h1 className="text-4xl font-light tracking-tight text-slate-900 sm:text-5xl">
            Prenota un appuntamento
          </h1>

          <p className="mt-4 text-sm text-slate-500">
            Il tuo benessere visivo, al centro.
          </p>
        </header>

        <div className="mb-10">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-800">
              Fase {step} di 4
            </p>

            <p className="text-right text-xs text-slate-500">
              {stepTitles[step - 1]}
            </p>
          </div>

          <div className="flex gap-2">
            {[1, 2, 3, 4].map((number) => (
              <div
                key={number}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  number <= step ? "bg-sky-800" : "bg-sky-100"
                }`}
              />
            ))}
          </div>
        </div>

        {step === 1 && (
          <>
            <section className="mb-10">
              <div className="mb-5 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-800 text-sm text-white shadow-sm shadow-sky-200">
                  1
                </span>

                <h2 className="text-xl font-medium text-slate-900">
                  Scegli il servizio
                </h2>
              </div>

              <div className="space-y-3">
                {services.map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => chooseService(item.name)}
                    className={`w-full min-w-0 rounded-2xl border p-4 text-left shadow-sm transition touch-manipulation sm:p-5 ${
                      selectedService === item.name
                        ? "border-sky-800 bg-sky-800 text-white shadow-md shadow-sky-200"
                        : "border-sky-100 bg-white/90 text-slate-900 hover:border-sky-300 hover:bg-sky-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-medium">{item.name}</span>

                      <span className="text-xl">
                        {selectedService === item.name ? "✓" : "→"}
                      </span>
                    </div>

                    <p className={`mt-2 text-sm ${
                      selectedService === item.name
                        ? "text-sky-100"
                        : "text-slate-500"
                    }`}>
                      {item.description}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            {service && (
              <section className="mb-10">
                <div className="mb-5 flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-800 text-sm text-white shadow-sm shadow-sky-200">
                    2
                  </span>

                  <h2 className="text-xl font-medium text-slate-900">
                    Scegli il collaboratore
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {service.staff.map((person) => (
                    <button
                      key={person}
                      type="button"
                      onClick={() => selectStaff(person)}
                      className={`rounded-2xl border p-5 text-left shadow-sm transition ${
                        selectedStaff === person
                          ? "border-sky-800 bg-sky-800 text-white shadow-md shadow-sky-200"
                          : "border-sky-100 bg-white/90 text-slate-900 hover:border-sky-300 hover:bg-sky-50"
                      }`}
                    >
                      <span className="font-medium">{person}</span>

                      <p className={`mt-1 text-sm ${
                        selectedStaff === person
                          ? "text-sky-100"
                          : "text-slate-500"
                      }`}>
                        Seleziona collaboratore
                      </p>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <section className="mb-10">
              <h2 className="mb-5 text-xl font-medium text-slate-900">
                Scegli la data
              </h2>

              <div className="rounded-2xl border border-sky-100 bg-white/90 p-4 shadow-sm sm:p-5">
                <div className="mb-6 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setVisibleMonth(changeMonth(visibleMonth, -1))}
                    disabled={!firstMonth || visibleMonth <= firstMonth}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-sky-100 text-xl text-sky-800 transition hover:border-sky-400 hover:bg-sky-50 disabled:opacity-20"
                    aria-label="Mese precedente"
                  >
                    ‹
                  </button>

                  <h3 className="text-lg font-medium text-slate-900">
                    {monthNames[month - 1]} {year}
                  </h3>

                  <button
                    type="button"
                    onClick={() => setVisibleMonth(changeMonth(visibleMonth, 1))}
                    disabled={!lastMonth || visibleMonth >= lastMonth}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-sky-100 text-xl text-sky-800 transition hover:border-sky-400 hover:bg-sky-50 disabled:opacity-20"
                    aria-label="Mese successivo"
                  >
                    ›
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-2 text-center">
                  {weekdays.map((day) => (
                    <div
                      key={day}
                      className="pb-2 text-xs font-semibold text-sky-700"
                    >
                      {day}
                    </div>
                  ))}

                  {calendarDays.map((day, index) => {
                    if (day === null) {
                      return <div key={`empty-${index}`} />;
                    }

                    const dateString =
                      `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

                    const available = isDateAvailable(dateString);
                    const storeClosed = closedDates.includes(dateString);
                    const staffAbsent = staffAbsentDates.includes(dateString);
                    const selected = selectedDate === dateString;

                    return (
                      <button
                        key={dateString}
                        type="button"
                        disabled={!available}
                        onClick={() => selectDate(day)}
                        className={`aspect-square rounded-full text-sm transition ${
                          selected
                            ? "bg-sky-800 font-semibold text-white shadow-md shadow-sky-200"
                            : storeClosed
                              ? "cursor-not-allowed bg-rose-50 text-rose-400 line-through"
                              : staffAbsent
                                ? "cursor-not-allowed bg-slate-100 text-slate-400 line-through"
                                : available
                                  ? "border border-transparent text-slate-800 hover:border-sky-400 hover:bg-sky-50"
                                  : "cursor-not-allowed text-slate-300"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-6 text-center text-xs text-slate-500">
                  Prenotazioni da almeno 24 ore fino a 90 giorni.
                </p>
              </div>
            </section>

            {selectedDate && (
              <section className="mb-10">
                <h2 className="mb-5 text-xl font-medium text-slate-900">
                  Scegli l'orario
                </h2>

                <p className="mb-4 text-sm capitalize text-slate-500">
                  {displayDate(selectedDate)}
                </p>

                {selectedStaffAbsent ? (
                  <p className="rounded-xl border border-sky-100 bg-sky-50 p-5 text-center text-sm text-slate-600">
                    Il collaboratore non è disponibile in questa data.
                    Scegli un altro giorno.
                  </p>
                ) : getAvailableTimes(selectedDate).length > 0 ? (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {getAvailableTimes(selectedDate).map((time) => (
                      <button
                        key={time}
                        type="button"
                        onClick={() => setSelectedTime(time)}
                        className={`rounded-xl border p-4 text-center font-medium shadow-sm transition ${
                          selectedTime === time
                            ? "border-sky-800 bg-sky-800 text-white shadow-md shadow-sky-200"
                            : "border-sky-100 bg-white text-slate-800 hover:border-sky-400 hover:bg-sky-50"
                        }`}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl border border-sky-100 bg-sky-50 p-5 text-center text-sm text-slate-600">
                    Non ci sono orari disponibili per questa data.
                    Scegli un altro giorno.
                  </p>
                )}

                <p className="mt-4 text-xs text-slate-400">
                  Orari provvisori: non verificano ancora le agende reali.
                </p>
              </section>
            )}
          </>
        )}

        {step === 3 && (
          <section>
            <h2 className="mb-3 text-xl font-medium text-slate-900">
              Inserisci i tuoi dati
            </h2>

            <p className="mb-6 text-sm text-slate-500">
              Ci servono per gestire la tua richiesta di appuntamento.
            </p>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Nome
                </label>

                <input
                  type="text"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Il tuo nome"
                  className="w-full rounded-xl border border-sky-100 bg-white p-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Cognome
                </label>

                <input
                  type="text"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Il tuo cognome"
                  className="w-full rounded-xl border border-sky-100 bg-white p-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Numero di telefono
                </label>

                <input
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Il tuo numero"
                  className="w-full rounded-xl border border-sky-100 bg-white p-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Email
                </label>

                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@email.it"
                  className="w-full rounded-xl border border-sky-100 bg-white p-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </div>
            </div>
          </section>
        )}

        {step === 4 && (
          <section>
            <h2 className="mb-3 text-xl font-medium text-slate-900">
              Riepilogo della prenotazione
            </h2>

            <p className="mb-6 text-sm text-slate-500">
              Controlla che tutti i dati siano corretti.
            </p>

            <div className="divide-y divide-sky-100 rounded-2xl border border-sky-100 bg-white/90">
              <div className="p-5">
                <p className="text-xs uppercase tracking-widest text-sky-700">
                  Servizio
                </p>
                <p className="mt-2 font-medium text-slate-900">{selectedService}</p>
              </div>

              <div className="p-5">
                <p className="text-xs uppercase tracking-widest text-sky-700">
                  Collaboratore
                </p>
                <p className="mt-2 font-medium text-slate-900">{selectedStaff}</p>
              </div>

              <div className="p-5">
                <p className="text-xs uppercase tracking-widest text-sky-700">
                  Data e orario
                </p>

                <p className="mt-2 font-medium capitalize text-slate-900">
                  {displayDate(selectedDate)}
                </p>

                <p className="mt-1 text-sm text-slate-600">
                  Ore {selectedTime}
                </p>
              </div>

              <div className="p-5">
                <p className="text-xs uppercase tracking-widest text-sky-700">
                  Dati cliente
                </p>

                <p className="mt-2 font-medium text-slate-900">
                  {firstName} {lastName}
                </p>

                <p className="mt-1 text-sm text-slate-600">{phone}</p>
                <p className="text-sm text-slate-600">{email}</p>
              </div>
            </div>

            {showTurnstile && (
              <div className="mt-5 rounded-xl border border-sky-100 bg-white p-4">
                <p className="mb-3 text-sm font-medium text-slate-700">Verifica di sicurezza</p>
                {turnstileSiteKey ? (
                  <div ref={turnstileContainerRef} />
                ) : (
                  <p className="text-sm text-rose-600">Verifica di sicurezza non configurata.</p>
                )}
                {turnstileError && (
                  <p className="mt-2 text-sm text-rose-600">Verifica non riuscita. Ricarica la pagina e riprova.</p>
                )}
                <p className="mt-2 text-xs text-slate-500">Dopo la verifica, premi nuovamente “Conferma prenotazione”.</p>
              </div>
            )}

            <div className="mt-5 rounded-xl border border-sky-100 bg-sky-50 p-4">
              <label className="flex items-start gap-3 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={privacyAccepted}
                  onChange={(e) => setPrivacyAccepted(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-sky-800"
                />
                <span>
                  Dichiaro di aver preso visione{" "}
                  <a
                    href="https://otticasorcetti.it/privacy-e-cookie-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-sky-800 underline"
                  >
                    dell'informativa Privacy
                  </a>
                  {" "}relativa alla gestione della prenotazione.
                </span>
              </label>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              Confermando, la prenotazione verrà registrata nel gestionale.
            </p>
          </section>
        )}

        <div className="mt-10 flex gap-3">
          {step > 1 && (
            <button
              type="button"
              onClick={goBack}
              className="flex-1 rounded-xl border border-sky-200 bg-white px-5 py-4 text-sm font-medium text-sky-900 transition hover:border-sky-500 hover:bg-sky-50"
            >
              Indietro
            </button>
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={goNext}
              disabled={!canContinue()}
              className="flex-1 rounded-xl bg-sky-800 px-5 py-4 text-sm font-medium text-white shadow-md shadow-sky-200 transition hover:bg-sky-900 disabled:cursor-not-allowed disabled:bg-sky-200 disabled:shadow-none"
            >
              Continua
            </button>
          ) : (
            <button
              type="button"
              onClick={() => confirmBooking()}
              disabled={!privacyAccepted || isSubmitting}
              className="flex-1 rounded-xl bg-sky-800 px-5 py-4 text-sm font-medium text-white shadow-md shadow-sky-200 transition hover:bg-sky-900 disabled:cursor-not-allowed disabled:bg-sky-300 disabled:shadow-none"
            >
              {isSubmitting ? "Invio in corso..." : "Conferma prenotazione"}
            </button>
          )}
        </div>

        <footer className="mt-16 border-t border-sky-100 pt-6 text-center">
          <p className="text-xs tracking-widest text-slate-400">
            OTTICA SORCETTI · PRENOTAZIONI ONLINE
          </p>
        </footer>

      </div>
    </main>
  );
}
