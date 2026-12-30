
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../utils/supabase";

export default function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [message, setMessage] = useState("");
  const [mfaStep, setMfaStep] = useState<"login" | "enroll" | "verify">("login");
  const [mfaFactorId, setMfaFactorId] = useState("");
  const [mfaChallengeId, setMfaChallengeId] = useState("");
  const [mfaQrCode, setMfaQrCode] = useState("");
  const [mfaSecret, setMfaSecret] = useState("");
  const [mfaCode, setMfaCode] = useState("");

  const [appointments, setAppointments] = useState<any[]>([]);
  const [selectedAppointment, setSelectedAppointment] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [customerSearch, setCustomerSearch] = useState("");
const [customers, setCustomers] = useState<any[]>([]);
const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
const [customerLoading, setCustomerLoading] = useState(false);
const [customerAppointments, setCustomerAppointments] = useState<any[]>([]);
const [customerHistoryLoading, setCustomerHistoryLoading] = useState(false);
const [customerPurchases, setCustomerPurchases] = useState<any[]>([]);
const [salesPurchases, setSalesPurchases] = useState<any[]>([]);
const [salesLoading, setSalesLoading] = useState(false);
const [salesError, setSalesError] = useState("");
const [purchaseLoading, setPurchaseLoading] = useState(false);
const [purchaseSaving, setPurchaseSaving] = useState(false);
const [purchaseMessage, setPurchaseMessage] = useState("");
const [purchaseProductName, setPurchaseProductName] = useState("");
const [purchaseDate, setPurchaseDate] = useState("");

  useEffect(() => {
    setPurchaseDate(new Date().toLocaleDateString("en-CA"));
  }, []);
const [purchaseAmount, setPurchaseAmount] = useState("");
const [purchaseNotes, setPurchaseNotes] = useState("");
const [editingCustomer, setEditingCustomer] = useState(false);
const [customerSaving, setCustomerSaving] = useState(false);
const [customerMessage, setCustomerMessage] = useState("");

const [editCustomerFirstName, setEditCustomerFirstName] = useState("");
const [editCustomerLastName, setEditCustomerLastName] = useState("");
const [editCustomerPhone, setEditCustomerPhone] = useState("");
const [editCustomerEmail, setEditCustomerEmail] = useState("");
  const [editingAppointment, setEditingAppointment] = useState(false);
const [appointmentMessage, setAppointmentMessage] = useState("");
const [appointmentSaving, setAppointmentSaving] = useState(false);

const [editDate, setEditDate] = useState("");
const [editTime, setEditTime] = useState("");
const [editStaff, setEditStaff] = useState("");

  const [staffList, setStaffList] = useState<any[]>([]);
  const [bookingServices, setBookingServices] = useState<any[]>([]);
  const [newAppointmentOpen, setNewAppointmentOpen] = useState(false);
  const [newAppointmentSaving, setNewAppointmentSaving] = useState(false);
  const [newAppointmentMessage, setNewAppointmentMessage] = useState("");
  const [newFirstName, setNewFirstName] = useState("");
  const [newLastName, setNewLastName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newService, setNewService] = useState("");
  const [newStaff, setNewStaff] = useState("");
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [newAvailableTimes, setNewAvailableTimes] = useState<string[]>([]);
  const [newTimesLoading, setNewTimesLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadNewAppointmentTimes() {
      setNewTime("");
      setNewAvailableTimes([]);

      if (!newAppointmentOpen || !newService || !newStaff || !newDate) return;

      setNewTimesLoading(true);
      setNewAppointmentMessage("");

      try {
        const weekdayDate = new Date(`${newDate}T12:00:00`);
        const weekday = weekdayDate.getDay() === 0 ? 7 : weekdayDate.getDay();

        if (weekday === 7) {
          if (!cancelled) setNewAppointmentMessage("Il negozio è chiuso la domenica.");
          return;
        }

        const { data: staffData, error: staffError } = await supabase
          .from("staff")
          .select("id")
          .eq("name", newStaff)
          .eq("is_active", true)
          .single();

        if (staffError || !staffData) {
          throw new Error(staffError?.message || "Collaboratore non trovato.");
        }

        const [{ data: availabilityData, error: availabilityError }, { data: unavailableData, error: unavailableError }] = await Promise.all([
          supabase
            .from("staff_availability")
            .select("start_time, end_time")
            .eq("staff_id", staffData.id)
            .eq("weekday", weekday)
            .eq("is_active", true),
          supabase.rpc("get_unavailable_times", {
            p_staff_name: newStaff,
            p_service_name: newService,
            p_date: newDate,
          }),
        ]);

        if (availabilityError) throw availabilityError;
        if (unavailableError) throw unavailableError;

        const unavailable = new Set(
          (unavailableData ?? []).map((item: any) => String(item.start_time).slice(0, 5))
        );
        const candidates = ["11:00", "11:30", "12:00", "16:30", "17:30", "18:30"];
        const available = candidates.filter((time) => {
          const withinSchedule = (availabilityData ?? []).some((range: any) =>
            time >= String(range.start_time).slice(0, 5) &&
            time <= String(range.end_time).slice(0, 5)
          );
          const start = new Date(`${newDate}T${time}:00`);
          const withinBookingWindow = start.getTime() >= Date.now() + 24 * 60 * 60 * 1000 &&
            start.getTime() <= Date.now() + 90 * 24 * 60 * 60 * 1000;
          return withinSchedule && withinBookingWindow && !unavailable.has(time);
        });

        if (!cancelled) {
          setNewAvailableTimes(available);
          if (available.length === 0) {
            setNewAppointmentMessage("Non ci sono orari disponibili per questa data.");
          }
        }
      } catch (error: any) {
        if (!cancelled) {
          console.error("Errore caricamento orari disponibili:", error.message);
          setNewAppointmentMessage("Non è stato possibile caricare gli orari disponibili. Riprova.");
        }
      } finally {
        if (!cancelled) setNewTimesLoading(false);
      }
    }

    loadNewAppointmentTimes();
    return () => { cancelled = true; };
  }, [newAppointmentOpen, newService, newStaff, newDate]);

  const [absences, setAbsences] = useState<any[]>([]);

  const [absenceStaff, setAbsenceStaff] = useState("");
  const [absenceStart, setAbsenceStart] = useState("");
  const [absenceEnd, setAbsenceEnd] = useState("");
  const [absenceType, setAbsenceType] = useState("full");
  const [absenceMode, setAbsenceMode] = useState("staff");
  const [absenceReason, setAbsenceReason] = useState("");
  const [absenceStartTime, setAbsenceStartTime] = useState("09:00");
  const [absenceEndTime, setAbsenceEndTime] = useState("13:00");
  const [absenceMessage, setAbsenceMessage] = useState("");
  const [absenceLoading, setAbsenceLoading] = useState(false);
  const [editingAbsenceId, setEditingAbsenceId] = useState("");

  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [appointmentsError, setAppointmentsError] = useState("");

  const [currentMonth, setCurrentMonth] = useState(
    new Date(2000, 0, 1)
  );

  useEffect(() => {
    setCurrentMonth(new Date());

    // Supabase reindirizza qui dopo il clic sul link di recupero.
    const params = new URLSearchParams(window.location.search);
    if (params.get("reset") === "1") {
      setRecoveryMode(true);
      setChecking(false);
      return;
    }

    checkAdmin();
  }, []);

  async function loadAdminData() {
    setIsAdmin(true);
    await loadAppointments();
    await loadStaff();
    await loadBookingServices();
    await loadAbsences();
    await loadSalesOverview();
  }

  async function prepareMfaForCurrentSession() {
    const { data: assurance, error: assuranceError } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

    if (assuranceError) {
      setMessage("Impossibile verificare il livello di sicurezza. Accedi di nuovo.");
      await supabase.auth.signOut();
      setMfaStep("login");
      return;
    }

    const { data: factorsData, error: factorsError } =
      await supabase.auth.mfa.listFactors();

    if (factorsError) {
      setMessage("Impossibile controllare Google Authenticator. Riprova.");
      await supabase.auth.signOut();
      setMfaStep("login");
      return;
    }

    const verifiedTotp = (factorsData?.totp ?? []).find(
      (factor: any) => factor.status === "verified"
    );

    if (!verifiedTotp) {
      setMfaStep("enroll");
      setMessage("Configura Google Authenticator per proteggere l'accesso al gestionale.");
      return;
    }

    setMfaFactorId(verifiedTotp.id);

    if (assurance.currentLevel === "aal2") {
      setMfaStep("login");
      setMessage("");
      await loadAdminData();
      return;
    }

    const { data: challengeData, error: challengeError } =
      await supabase.auth.mfa.challenge({ factorId: verifiedTotp.id });

    if (challengeError || !challengeData) {
      setMessage("Non è stato possibile avviare la verifica. Riprova ad accedere.");
      await supabase.auth.signOut();
      setMfaStep("login");
      return;
    }

    setMfaChallengeId(challengeData.id);
    setMfaStep("verify");
    setMessage("Inserisci il codice temporaneo mostrato da Google Authenticator.");
  }

  async function checkAdmin() {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data, error } = await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error || !data) {
          await supabase.auth.signOut();
          setIsAdmin(false);
        } else {
          await prepareMfaForCurrentSession();
        }
      }
    } catch (error) {
      console.error("Errore controllo accesso amministratore:", error);
      setMessage("Errore durante il controllo dell'accesso. Riprova.");
    } finally {
      setChecking(false);
    }
  }

  async function loadAppointments() {
    setAppointmentsLoading(true);
    setAppointmentsError("");

    const { data, error } = await supabase
      .from("appointments")
      .select(`
        id,
        starts_at,
        ends_at,
        status,
        customers (
          first_name,
          last_name,
          phone,
          email
        ),
        services (
          name
        ),
        staff (
          name
        )
      `)
      .order("starts_at", { ascending: true });

    if (error) {
      console.error("Errore appuntamenti:", error.message);
      setAppointmentsError(
        "Impossibile caricare gli appuntamenti."
      );
      setAppointmentsLoading(false);
      return;
    }

    setAppointments(data ?? []);
    setAppointmentsLoading(false);
  }

  async function loadStaff() {
    const { data, error } = await supabase
      .from("staff")
      .select("id, name")
      .eq("is_active", true)
      .order("name");

    if (error) {
      console.error("Errore collaboratori:", error.message);
      return;
    }

    setStaffList(data ?? []);
  }

  async function loadBookingServices() {
    const { data, error } = await supabase
      .from("services")
      .select(`
        name,
        staff_services (
          staff (
            name
          )
        )
      `)
      .eq("is_active", true)
      .order("name");

    if (error) {
      console.error("Errore caricamento servizi:", error.message);
      return;
    }

    setBookingServices(
      (data ?? []).map((item: any) => ({
        name: item.name,
        staff: (item.staff_services ?? [])
          .map((link: any) => link.staff?.name)
          .filter(Boolean),
      }))
    );
  }

  async function loadAbsences() {
    const { data, error } = await supabase
      .from("staff_absences")
      .select(`
        id,
        staff_id,
        start_at,
        end_at,
        reason,
        staff (
          name
        )
      `)
      .order("start_at", { ascending: true });

    if (error) {
      console.error("Errore assenze:", error.message);
      return;
    }

    setAbsences(data ?? []);
  }

  async function saveAbsence() {
    if (!absenceStart || !absenceEnd) {
      setAbsenceMessage("Inserisci le date dell'assenza.");
      return;
    }

    if (absenceMode === "staff" && !absenceStaff) {
      setAbsenceMessage("Seleziona un collaboratore.");
      return;
    }

    const makeLocalDate = (date: string, time: string) => {
      const [year, month, day] = date.split("-").map(Number);
      const [hour, minute] = time.split(":").map(Number);

      return new Date(
        year,
        month - 1,
        day,
        hour,
        minute
      );
    };

    let startAt: Date;
    let endAt: Date;

    if (absenceType === "full") {
      startAt = makeLocalDate(absenceStart, "00:00");

      const [year, month, day] = absenceEnd
        .split("-")
        .map(Number);

      endAt = new Date(year, month - 1, day + 1, 0, 0);
    } else {
      if (absenceStart !== absenceEnd) {
        setAbsenceMessage(
          "Per un'assenza parziale seleziona un solo giorno."
        );
        return;
      }

      startAt = makeLocalDate(
        absenceStart,
        absenceStartTime
      );

      endAt = makeLocalDate(
        absenceEnd,
        absenceEndTime
      );

      if (endAt <= startAt) {
        setAbsenceMessage(
          "L'orario finale deve essere successivo a quello iniziale."
        );
        return;
      }
    }

    if (endAt <= startAt) {
      setAbsenceMessage("Controlla le date inserite.");
      return;
    }

    setAbsenceLoading(true);
    setAbsenceMessage("");

    const absenceData = {
      staff_id:
        absenceMode === "staff" ? absenceStaff : null,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      reason: absenceReason.trim() || null,
    };

    const { error } = editingAbsenceId
      ? await supabase
          .from("staff_absences")
          .update(absenceData)
          .eq("id", editingAbsenceId)
      : await supabase
          .from("staff_absences")
          .insert(absenceData);

    if (error) {
      console.error(
        "Errore salvataggio assenza:",
        error.message
      );
      setAbsenceMessage(
        "Errore durante il salvataggio dell'assenza."
      );
      setAbsenceLoading(false);
      return;
    }

    setAbsenceMessage("Assenza salvata correttamente.");
    setEditingAbsenceId("");
    setAbsenceStaff("");
    setAbsenceStart("");
    setAbsenceEnd("");
    setAbsenceReason("");
    setAbsenceType("full");
    setAbsenceMode("staff");

    await loadAbsences();
    setAbsenceLoading(false);
  }

  async function deleteAbsence(id: string) {
    const confirmed = window.confirm(
      "Vuoi davvero eliminare questa assenza?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("staff_absences")
      .delete()
      .eq("id", id);

    if (error) {
      console.error(
        "Errore eliminazione assenza:",
        error.message
      );
      setAbsenceMessage(
        "Errore durante l'eliminazione."
      );
      return;
    }

    setAbsenceMessage("Assenza eliminata correttamente.");
    await loadAbsences();
  }

  function editAbsence(absence: any) {
    const start = new Date(absence.start_at);
    const end = new Date(absence.end_at);

    const formatDate = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");

      return `${year}-${month}-${day}`;
    };

    const formatTime = (date: Date) => {
      const hours = String(date.getHours()).padStart(2, "0");
      const minutes = String(date.getMinutes()).padStart(2, "0");

      return `${hours}:${minutes}`;
    };

    const isFullDay =
      formatTime(start) === "00:00" &&
      formatTime(end) === "00:00";

    const lastDay = new Date(end);

    if (isFullDay) {
      lastDay.setDate(lastDay.getDate() - 1);
    }

    setEditingAbsenceId(absence.id);
    setAbsenceMode(absence.staff_id ? "staff" : "closure");
    setAbsenceStaff(absence.staff_id ?? "");
    setAbsenceStart(formatDate(start));
    setAbsenceEnd(formatDate(lastDay));
    setAbsenceType(isFullDay ? "full" : "partial");
    setAbsenceStartTime(formatTime(start));
    setAbsenceEndTime(formatTime(end));
    setAbsenceReason(absence.reason ?? "");
    setAbsenceMessage("Stai modificando un'assenza.");
  }

  function getCalendarDays() {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const startOffset = (firstDay.getDay() + 6) % 7;

    return [
      ...Array(startOffset).fill(null),
      ...Array.from(
        { length: lastDay.getDate() },
        (_, index) => index + 1
      ),
    ];
  }

  function changeMonth(offset: number) {
    setCurrentMonth(
      new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + offset,
        1
      )
    );
  }

  
function getAppointmentsForDay(day: number) {
  const year = currentMonth.getFullYear();
  const month = String(
    currentMonth.getMonth() + 1
  ).padStart(2, "0");
  const date = String(day).padStart(2, "0");

  const selectedDay = `${year}-${month}-${date}`;

  return appointments.filter((appointment) => {
    const matchesDate =
      appointment.starts_at?.slice(0, 10) === selectedDay;

    const matchesStatus =
      statusFilter === "all" ||
      appointment.status === statusFilter;

    return matchesDate && matchesStatus;
  });
}


  function getAbsencesForDay(day: number) {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const dayStart = new Date(year, month, day);
    const dayEnd = new Date(year, month, day + 1);

    return absences.filter((absence) => {
      const absenceStart = new Date(absence.start_at);
      const absenceEnd = new Date(absence.end_at);

      return (
        absenceStart < dayEnd &&
        absenceEnd > dayStart
      );
    });
  }

  async function sendPasswordReset() {
    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      setMessage("Inserisci prima il tuo indirizzo email.");
      return;
    }

    setLoading(true);
    setMessage("");

    const redirectTo = `${window.location.origin}/Admin?reset=1`;
    const { error } = await supabase.auth.resetPasswordForEmail(
      normalizedEmail,
      { redirectTo }
    );

    if (error) {
      setMessage("Non è stato possibile inviare l'email. Controlla l'indirizzo e riprova.");
    } else {
      setMessage("Se l'indirizzo è registrato, riceverai un'email con il link per reimpostare la password. Controlla anche la cartella spam.");
    }

    setLoading(false);
  }

  async function handlePasswordUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (newPassword.length < 8) {
      setMessage("La nuova password deve contenere almeno 8 caratteri.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setMessage("Le due password non coincidono.");
      return;
    }

    setLoading(true);
    setMessage("");

    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      setMessage("Il link potrebbe essere scaduto o non valido. Richiedi una nuova email di recupero.");
      setLoading(false);
      return;
    }

    setPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    setRecoveryMode(false);
    window.history.replaceState({}, document.title, window.location.pathname);
    setMessage("Password aggiornata correttamente. Ora puoi accedere con la nuova password.");
    await supabase.auth.signOut();
    setLoading(false);
  }

  async function handleLogin(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (error || !data.user) {
      setMessage("Email o password non corretti.");
      setLoading(false);
      return;
    }

    const { data: admin, error: adminError } =
      await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", data.user.id)
        .maybeSingle();

    if (adminError || !admin) {
      await supabase.auth.signOut();
      setMessage(
        "Non sei autorizzato ad accedere al gestionale."
      );
      setLoading(false);
      return;
    }

    setLoading(false);
    await prepareMfaForCurrentSession();
  }

  async function startMfaEnrollment() {
    setLoading(true);
    setMessage("");

    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Google Authenticator - Ottica Sorcetti",
    });

    if (error || !data) {
      setMessage(error?.message || "Non è stato possibile generare il QR code.");
      setLoading(false);
      return;
    }

    setMfaFactorId(data.id);
    setMfaQrCode(data.totp.qr_code);
    setMfaSecret(data.totp.secret);
    setMfaStep("enroll");
    setMessage("Scansiona il QR code con Google Authenticator, poi inserisci il codice generato.");
    setLoading(false);
  }

  async function verifyMfaCode() {
    const code = mfaCode.replace(/\s/g, "");
    if (!/^\d{6}$/.test(code) || !mfaFactorId) {
      setMessage("Inserisci il codice a 6 cifre mostrato da Google Authenticator.");
      return;
    }

    setLoading(true);
    setMessage("");

    let challengeId = mfaChallengeId;
    if (!challengeId) {
      const { data: challengeData, error: challengeError } =
        await supabase.auth.mfa.challenge({ factorId: mfaFactorId });

      if (challengeError || !challengeData) {
        setMessage(challengeError?.message || "Impossibile avviare la verifica.");
        setLoading(false);
        return;
      }
      challengeId = challengeData.id;
      setMfaChallengeId(challengeId);
    }

    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId: mfaFactorId,
      challengeId,
      code,
    });

    if (verifyError) {
      setMessage("Codice non valido o scaduto. Controlla l'app e riprova.");
      setMfaChallengeId("");
      setMfaCode("");
      setLoading(false);
      return;
    }

    setMfaCode("");
    setMfaChallengeId("");
    setMfaQrCode("");
    setMfaSecret("");
    setMfaStep("login");
    setMessage("");
    await loadAdminData();
    setLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setIsAdmin(false);
    setEmail("");
    setPassword("");
    setSelectedAppointment(null);
    setMfaStep("login");
    setMfaFactorId("");
    setMfaChallengeId("");
    setMfaQrCode("");
    setMfaSecret("");
    setMfaCode("");
  }

  async function saveAppointmentChanges() {
  if (!selectedAppointment) return;

  if (!editDate || !editTime || !editStaff) {
    setAppointmentMessage("Completa tutti i campi.");
    return;
  }

  setAppointmentSaving(true);
  setAppointmentMessage("");

  const startsAt = new Date(
    `${editDate}T${editTime}:00`
  ).toISOString();

  const { error } = await supabase.rpc("update_booking", {
    p_appointment_id: selectedAppointment.id,
    p_staff_name: editStaff,
    p_starts_at: startsAt,
  });

  if (error) {
    console.error("Errore modifica appuntamento:", error.message);
    setAppointmentMessage(error.message);
    setAppointmentSaving(false);
    return;
  }

  await loadAppointments();

  setSelectedAppointment(null);
  setEditingAppointment(false);
  setAppointmentSaving(false);
  setAppointmentMessage("");
}

async function saveNewAppointment() {
  if (
    !newFirstName.trim() ||
    !newLastName.trim() ||
    !newPhone.trim() ||
    !newEmail.trim() ||
    !newService ||
    !newStaff ||
    !newDate ||
    !newTime
  ) {
    setNewAppointmentMessage("Completa tutti i campi.");
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) {
    setNewAppointmentMessage("Inserisci un indirizzo email valido.");
    return;
  }

  const startsAt = new Date(`${newDate}T${newTime}:00`);

  if (Number.isNaN(startsAt.getTime())) {
    setNewAppointmentMessage("Data o orario non validi.");
    return;
  }

  setNewAppointmentSaving(true);
  setNewAppointmentMessage("");

  const { error } = await supabase.rpc("create_admin_booking", {
    p_first_name: newFirstName.trim(),
    p_last_name: newLastName.trim(),
    p_phone: newPhone.trim(),
    p_email: newEmail.trim(),
    p_service_name: newService,
    p_staff_name: newStaff,
    p_starts_at: startsAt.toISOString(),
  });

  if (error) {
    console.error("Errore creazione appuntamento:", error.message);
    setNewAppointmentMessage(error.message);
    setNewAppointmentSaving(false);
    return;
  }

  await loadAppointments();

  setNewAppointmentOpen(false);
  setNewAppointmentSaving(false);
  setNewAppointmentMessage("");
  setNewFirstName("");
  setNewLastName("");
  setNewPhone("");
  setNewEmail("");
  setNewService("");
  setNewStaff("");
  setNewDate("");
  setNewTime("");
}


async function sendAppointmentStatusEmail(
  appointmentId: string,
  status: "booked" | "cancelled"
) {
  try {
    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    const accessToken = sessionData.session?.access_token;

    if (sessionError || !accessToken) {
      throw new Error("Sessione amministratore non disponibile.");
    }

    const response = await fetch("/api/booking-status-email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        appointmentId,
        status,
      }),
    });

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.error || "Invio email non riuscito.");
    }

    return true;
  } catch (error) {
    console.error("Errore notifica appuntamento:", error);
    return false;
  }
}

async function cancelAppointment() {
  if (!selectedAppointment) return;

  const confirmed = window.confirm(
    "Vuoi davvero annullare questa prenotazione? Rimarrà nello storico e l'orario tornerà disponibile."
  );

  if (!confirmed) return;

  setAppointmentSaving(true);
  setAppointmentMessage("");

  const appointmentId = selectedAppointment.id;

  const { data, error } = await supabase
    .from("appointments")
    .update({ status: "cancelled" })
    .eq("id", appointmentId)
    .in("status", ["pending", "booked"])
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Errore annullamento:", error?.message);
    setAppointmentMessage("Impossibile annullare la prenotazione.");
    setAppointmentSaving(false);
    return;
  }

  const emailSent = await sendAppointmentStatusEmail(
    appointmentId,
    "cancelled"
  );

  await loadAppointments();

  setSelectedAppointment(null);
  setEditingAppointment(false);
  setAppointmentSaving(false);

  if (!emailSent) {
    window.alert(
      "Appuntamento annullato, ma non è stato possibile inviare l'email al cliente."
    );
  }

  setAppointmentMessage("");
}

async function updateAppointmentStatus(newStatus: string) {
  if (!selectedAppointment) return;

  setAppointmentSaving(true);
  setAppointmentMessage("");

  const appointmentId = selectedAppointment.id;

  const { data, error } = await supabase
    .from("appointments")
    .update({ status: newStatus })
    .eq("id", appointmentId)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Errore modifica stato:", error?.message);
    setAppointmentMessage("Impossibile aggiornare lo stato.");
    setAppointmentSaving(false);
    return;
  }

  let emailSent = true;

  if (newStatus === "booked") {
    emailSent = await sendAppointmentStatusEmail(
      appointmentId,
      "booked"
    );
  }

  await loadAppointments();

  setSelectedAppointment(null);
  setEditingAppointment(false);
  setAppointmentSaving(false);

  if (!emailSent) {
    window.alert(
      "Appuntamento aggiornato, ma non è stato possibile inviare l'email al cliente."
    );
  }

  setAppointmentMessage("");
}





async function searchCustomers() {
  const search = customerSearch.trim();

  if (!search) {
    setCustomers([]);
    setSelectedCustomer(null);
    setSelectedCustomerIds([]);
    setCustomerAppointments([]);
    setCustomerPurchases([]);
    setPurchaseMessage("");
    return;
  }

  setCustomerLoading(true);
  setSelectedCustomer(null);
  setSelectedCustomerIds([]);
  setCustomerAppointments([]);
  setCustomerPurchases([]);
  setPurchaseMessage("");
  setCustomerMessage("");

  const words = search.split(/\s+/).filter(Boolean);

  let query = supabase
    .from("customers")
    .select("id, first_name, last_name, phone, email");

  if (words.length >= 2) {
    const first = words[0];
    const last = words.slice(1).join(" ");

    query = query.or(
      `and(first_name.ilike.%${first}%,last_name.ilike.%${last}%),and(first_name.ilike.%${last}%,last_name.ilike.%${first}%),phone.ilike.%${search}%`
    );
  } else {
    query = query.or(
      `first_name.ilike.%${search}%,last_name.ilike.%${search}%,phone.ilike.%${search}%`
    );
  }

  const { data, error } = await query
    .order("last_name", { ascending: true })
    .limit(100);

  if (error) {
    console.error("Errore ricerca clienti:", error.message);
    setCustomers([]);
    setCustomerLoading(false);
    return;
  }

  // Raggruppa i record duplicati con stesso nome, cognome e telefono.
  const groups = new Map<string, any>();

  for (const customer of data ?? []) {
    const normalize = (value: string | null | undefined) =>
      (value ?? "").trim().toLocaleLowerCase("it-IT").replace(/\s+/g, " ");

    const firstName = normalize(customer.first_name);
    const lastName = normalize(customer.last_name);
    const phone = normalize(customer.phone);
    const key = `${firstName}|${lastName}|${phone}`;

    if (!groups.has(key)) {
      groups.set(key, {
        ...customer,
        ids: [customer.id],
      });
    } else {
      const existing = groups.get(key);
      existing.ids.push(customer.id);
      if (!existing.email && customer.email) existing.email = customer.email;
      if (!existing.phone && customer.phone) existing.phone = customer.phone;
    }
  }

  const results = Array.from(groups.values());
  setCustomers(results);

  if (results.length === 1) {
    setSelectedCustomer(results[0]);
    setSelectedCustomerIds(results[0].ids);
    await loadCustomerAppointments(results[0].ids);
    await loadCustomerPurchases(results[0].ids);
  }

  setCustomerLoading(false);
}


function startEditingCustomer() {
  if (!selectedCustomer) return;

  setEditCustomerFirstName(selectedCustomer.first_name || "");
  setEditCustomerLastName(selectedCustomer.last_name || "");
  setEditCustomerPhone(selectedCustomer.phone || "");
  setEditCustomerEmail(selectedCustomer.email || "");

  setCustomerMessage("");
  setEditingCustomer(true);
}



async function saveCustomerChanges() {
  if (!selectedCustomer) return;

  if (
    !editCustomerFirstName.trim() ||
    !editCustomerLastName.trim() ||
    !editCustomerPhone.trim()
  ) {
    setCustomerMessage("Compila nome, cognome e telefono.");
    return;
  }

  setCustomerSaving(true);
  setCustomerMessage("");

  const updatedCustomer = {
    first_name: editCustomerFirstName.trim(),
    last_name: editCustomerLastName.trim(),
    phone: editCustomerPhone.trim(),
    email: editCustomerEmail.trim() || null,
  };

  const customerIds =
    selectedCustomerIds.length > 0
      ? selectedCustomerIds
      : [selectedCustomer.id];

  const { error } = await supabase
    .from("customers")
    .update(updatedCustomer)
    .in("id", customerIds);

  if (error) {
    console.error("Errore modifica cliente:", error.message);
    setCustomerMessage("Errore durante il salvataggio.");
    setCustomerSaving(false);
    return;
  }

  const updated = {
    ...selectedCustomer,
    ...updatedCustomer,
  };

  setSelectedCustomer(updated);

  setCustomers((previous) =>
    previous.map((customer) =>
      customer.id === updated.id ? updated : customer
    )
  );

  setEditingCustomer(false);
  setCustomerSaving(false);
  setCustomerMessage("Dati cliente aggiornati correttamente.");
}


async function loadCustomerAppointments(customerIds: string[] | string) {
  setCustomerHistoryLoading(true);
  setCustomerAppointments([]);

  const ids = Array.isArray(customerIds) ? customerIds : [customerIds];

  const { data, error } = await supabase
    .from("appointments")
    .select(`
      id,
      starts_at,
      ends_at,
      status,
      services (
        name
      ),
      staff (
        name
      )
    `)
    .in("customer_id", ids)
    .order("starts_at", { ascending: false });

  if (error) {
    console.error("Errore storico cliente:", error.message);
    setCustomerAppointments([]);
  } else {
    setCustomerAppointments(data ?? []);
  }

  setCustomerHistoryLoading(false);
}


async function loadCustomerPurchases(customerIds: string[] | string) {
  setPurchaseLoading(true);
  setPurchaseMessage("");

  const ids = Array.isArray(customerIds) ? customerIds : [customerIds];
  const { data, error } = await supabase
    .from("customer_purchases")
    .select("id, customer_id, product_name, purchase_date, amount, notes, created_at")
    .in("customer_id", ids)
    .order("purchase_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Errore caricamento acquisti:", error.message);
    setCustomerPurchases([]);
    setPurchaseMessage("Impossibile caricare gli acquisti. Controlla la tabella e i permessi su Supabase.");
  } else {
    setCustomerPurchases(data ?? []);
  }

  setPurchaseLoading(false);
}


async function loadSalesOverview() {
  setSalesLoading(true);
  setSalesError("");

  const { data, error } = await supabase
    .from("customer_purchases")
    .select("id, customer_id, purchase_date, amount, product_name")
    .order("purchase_date", { ascending: false });

  if (error) {
    console.error("Errore panoramica vendite:", error.message);
    setSalesPurchases([]);
    setSalesError("Impossibile caricare le vendite. Verifica i permessi della tabella customer_purchases.");
  } else {
    setSalesPurchases(data ?? []);
  }

  setSalesLoading(false);
}

async function addCustomerPurchase() {
  if (!selectedCustomer) return;

  const productName = purchaseProductName.trim();
  const amount = Number(purchaseAmount.replace(",", "."));

  if (!productName || !purchaseDate || !purchaseAmount.trim() || !Number.isFinite(amount) || amount < 0) {
    setPurchaseMessage("Inserisci prodotto, data e un importo valido.");
    return;
  }

  const customerId = selectedCustomerIds[0] || selectedCustomer.id;
  setPurchaseSaving(true);
  setPurchaseMessage("");

  const { error } = await supabase.from("customer_purchases").insert({
    customer_id: customerId,
    product_name: productName,
    purchase_date: purchaseDate,
    amount,
    notes: purchaseNotes.trim() || null,
  });

  if (error) {
    console.error("Errore registrazione acquisto:", error.message);
    setPurchaseMessage("Errore durante il salvataggio dell'acquisto.");
    setPurchaseSaving(false);
    return;
  }

  setPurchaseProductName("");
  setPurchaseAmount("");
  setPurchaseNotes("");
  await loadCustomerPurchases(selectedCustomerIds.length ? selectedCustomerIds : [selectedCustomer.id]);
  setPurchaseMessage("Acquisto registrato correttamente.");
  setPurchaseSaving(false);
}


async function deleteCustomerPurchase(purchaseId: string) {
  if (!window.confirm("Vuoi eliminare questo acquisto?")) return;

  const { error } = await supabase
    .from("customer_purchases")
    .delete()
    .eq("id", purchaseId);

  if (error) {
    console.error("Errore eliminazione acquisto:", error.message);
    setPurchaseMessage("Errore durante l'eliminazione dell'acquisto.");
    return;
  }

  await loadCustomerPurchases(selectedCustomerIds.length ? selectedCustomerIds : [selectedCustomer.id]);
  setPurchaseMessage("Acquisto eliminato.");
}


  function startEditingAppointment() {
  if (!selectedAppointment) return;

  const start = new Date(selectedAppointment.starts_at);

  const localDate = [
    start.getFullYear(),
    String(start.getMonth() + 1).padStart(2, "0"),
    String(start.getDate()).padStart(2, "0"),
  ].join("-");

  const localTime = [
    String(start.getHours()).padStart(2, "0"),
    String(start.getMinutes()).padStart(2, "0"),
  ].join(":");

  setEditDate(localDate);
  setEditTime(localTime);
  setEditStaff(selectedAppointment.staff?.name || "");
  setAppointmentMessage("");
  setEditingAppointment(true);
}

  function formatDateTime(dateString: string) {
    return new Date(dateString).toLocaleString("it-IT", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const customerAppointmentStats = {
    total: customerAppointments.length,
    completed: customerAppointments.filter(
      (appointment) => appointment.status === "completed"
    ).length,
    cancelled: customerAppointments.filter(
      (appointment) => appointment.status === "cancelled"
    ).length,
    noShow: customerAppointments.filter(
      (appointment) => appointment.status === "no_show"
    ).length,
    future: customerAppointments.filter(
      (appointment) =>
        appointment.status === "booked" &&
        new Date(appointment.starts_at).getTime() >= Date.now()
    ).length,
  };

  if (checking) {
    return (
      <main className="grid min-h-screen place-items-center">
        Caricamento...
      </main>
    );
  }

  if (recoveryMode) {
    return (
      <main className="min-h-screen bg-white px-6 py-12 text-black">
        <div className="mx-auto mt-12 max-w-md">
          <h1 className="text-center text-3xl font-semibold">Ottica Sorcetti</h1>
          <p className="mt-3 text-center text-sm text-neutral-500">
            Reimposta la password dell'area amministratore
          </p>

          <form onSubmit={handlePasswordUpdate} className="mt-10 space-y-5">
            <div>
              <label className="mb-2 block text-sm">Nuova password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
                autoComplete="new-password"
                className="w-full rounded-lg border border-neutral-300 p-3 outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm">Conferma nuova password</label>
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                minLength={8}
                required
                autoComplete="new-password"
                className="w-full rounded-lg border border-neutral-300 p-3 outline-none focus:border-black"
              />
            </div>

            {message && <p className="text-sm text-red-600">{message}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-black p-3 font-medium text-white disabled:opacity-50"
            >
              {loading ? "Aggiornamento..." : "Salva nuova password"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  if (isAdmin) {
    return (
      <main className="min-h-screen bg-white p-8 text-black">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-6">
            <h1 className="text-2xl font-semibold">
              Ottica Sorcetti
            </h1>

            <button
              onClick={handleLogout}
              className="text-sm underline"
            >
              Esci
            </button>
          </div>

          <h2 className="mt-10 text-3xl font-semibold">
            Area amministratore
          </h2>

          <p className="mt-3 text-neutral-500">
            Benvenuto nel gestionale di Ottica Sorcetti.
          </p>

          <div className="mt-8">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                
<div className="mb-4">
  <button
    type="button"
    onClick={() => {
      setNewAppointmentMessage("");
      setNewAppointmentOpen(true);
    }}
    className="w-full rounded-lg bg-black px-5 py-3 text-sm font-medium text-white transition hover:bg-neutral-800 sm:w-auto"
  >
     Aggiungi appuntamento
  </button>
</div>

<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
  <h3 className="text-xl font-semibold">
    Calendario appuntamenti
  </h3>

  <div className="flex items-center gap-3">
    <label
      htmlFor="statusFilter"
      className="text-sm font-medium text-neutral-600"
    >
      Filtra:
    </label>

    <select
      id="statusFilter"
      value={statusFilter}
      onChange={(e) => setStatusFilter(e.target.value)}
      className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
    >
      <option value="all">Tutte le prenotazioni</option>
      <option value="pending">In attesa di conferma</option>
      <option value="booked">Confermati</option>
      <option value="completed">Completate</option>
      <option value="cancelled">Annullate</option>
      <option value="no_show">Cliente non presentato</option>
    </select>
  </div>
</div>


                <p className="mt-1 text-sm text-neutral-500">
                  Tutti gli appuntamenti del mese
                </p>
              </div>

              <div className="flex w-full items-center justify-center gap-3 sm:w-auto sm:justify-end">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  className="rounded-lg border border-neutral-200 px-4 py-2 hover:border-black"
                >
                  ←
                </button>

                <span className="min-w-36 text-center font-medium capitalize">
                  {currentMonth.toLocaleDateString("it-IT", {
                    month: "long",
                    year: "numeric",
                  })}
                </span>

                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  className="rounded-lg border border-neutral-200 px-4 py-2 hover:border-black"
                >
                  →
                </button>
              </div>
            </div>

            {appointmentsLoading && (
              <p className="mb-4 text-sm text-neutral-500">
                Caricamento appuntamenti...
              </p>
            )}

            {appointmentsError && (
              <p className="mb-4 text-sm text-red-600">
                {appointmentsError}
              </p>
            )}

            <div className="overflow-hidden rounded-xl border border-neutral-200">
              <div className="grid grid-cols-7 bg-neutral-50">
                {[
                  "Lun",
                  "Mar",
                  "Mer",
                  "Gio",
                  "Ven",
                  "Sab",
                  "Dom",
                ].map((day) => (
                  <div
                    key={day}
                    className="border-b border-neutral-200 p-3 text-center text-xs font-semibold text-neutral-500"
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7">
                {getCalendarDays().map((day, index) => {
                  const dayAppointments = day
                    ? getAppointmentsForDay(day)
                    : [];

                  const dayAbsences = day
                    ? getAbsencesForDay(day)
                    : [];

                  return (
                    <div
                      key={index}
                      className="min-h-28 border-b border-r border-neutral-100 p-2"
                    >
                      {day && (
                        <>
                          <div className="mb-2 text-sm font-medium">
                            {day}
                          </div>

                          {dayAbsences.map((absence: any) => (
                            <div
                              key={absence.id}
                              className={`mb-1 rounded px-1 py-1 text-[10px] font-medium ${
                                absence.staff_id
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {absence.staff_id
                                ? absence.staff?.name || "Assente"
                                : "NEGOZIO CHIUSO"}
                            </div>
                          ))}

                          <div className="space-y-1">
                            
{dayAppointments.map(
  (appointment: any) => (
    <button
      key={appointment.id}
      type="button"
      onClick={() =>
        setSelectedAppointment(appointment)
      }
      className={`w-full rounded-md p-1.5 text-left text-xs transition ${
        appointment.status === "pending"
          ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
          : appointment.status === "booked"
            ? "bg-green-100 text-green-800 hover:bg-green-200"
            : appointment.status === "completed"
              ? "bg-blue-100 text-blue-800 hover:bg-blue-200"
              : appointment.status === "no_show"
                ? "bg-red-100 text-red-800 hover:bg-red-200"
                : appointment.status === "cancelled"
                  ? "bg-neutral-100 text-neutral-500"
                  : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
      }`}
    >
      <div className="font-semibold">
        {new Date(
          appointment.starts_at
        ).toLocaleTimeString("it-IT", {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </div>

      <div className="truncate">
        {appointment.customers?.first_name}{" "}
        {appointment.customers?.last_name}
      </div>

      <div className="truncate text-neutral-500">
        {appointment.staff?.name}
      </div>
    </button>
  )
)}

                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="mt-4 text-xs text-neutral-400">
              Appuntamenti caricati dal database. Clicca su una
              prenotazione per visualizzarne i dettagli.
            </p>

            
<section className="mt-12 border-t border-neutral-200 pt-8">
  <div className="mb-5">
    <h3 className="text-xl font-semibold">Panoramica vendite</h3>
    <p className="mt-2 text-sm text-neutral-500">
      Riepilogo degli acquisti registrati nel gestionale.
    </p>
  </div>

  {(() => {
    const currentMonth = new Date().toLocaleDateString("en-CA").slice(0, 7);
    const totalRevenue = salesPurchases.reduce(
      (total, purchase) => total + Number(purchase.amount || 0),
      0
    );
    const monthlyPurchases = salesPurchases.filter(
      (purchase) => purchase.purchase_date?.slice(0, 7) === currentMonth
    );
    const monthlyRevenue = monthlyPurchases.reduce(
      (total, purchase) => total + Number(purchase.amount || 0),
      0
    );
    const customersWithPurchases = new Set(
      salesPurchases.map((purchase) => purchase.customer_id)
    ).size;

    return (
      <>
        {salesError && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {salesError}
          </p>
        )}

        {salesLoading ? (
          <p className="py-4 text-sm text-neutral-500">Caricamento vendite...</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-neutral-200 p-4">
              <p className="text-sm text-neutral-500">Fatturato registrato</p>
              <p className="mt-2 text-2xl font-semibold">
                {totalRevenue.toLocaleString("it-IT", { style: "currency", currency: "EUR" })}
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 p-4">
              <p className="text-sm text-neutral-500">Vendite del mese</p>
              <p className="mt-2 text-2xl font-semibold">
                {monthlyRevenue.toLocaleString("it-IT", { style: "currency", currency: "EUR" })}
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 p-4">
              <p className="text-sm text-neutral-500">Prodotti venduti</p>
              <p className="mt-2 text-2xl font-semibold">{salesPurchases.length}</p>
            </div>
            <div className="rounded-xl border border-neutral-200 p-4">
              <p className="text-sm text-neutral-500">Clienti con acquisti</p>
              <p className="mt-2 text-2xl font-semibold">{customersWithPurchases}</p>
            </div>
          </div>
        )}

        <p className="mt-3 text-xs text-neutral-400">
          I totali comprendono esclusivamente gli acquisti inseriti nel gestionale.
          La spesa del singolo cliente è disponibile nella sua scheda.
        </p>

        <button
          type="button"
          onClick={loadSalesOverview}
          disabled={salesLoading}
          className="mt-4 rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 disabled:opacity-50"
        >
          {salesLoading ? "Aggiornamento..." : "Aggiorna dati vendite"}
        </button>
      </>
    );
  })()}
</section>

<section className="mt-12 border-t border-neutral-200 pt-8">
  <h3 className="text-xl font-semibold">
    Ricerca clienti
  </h3>

  <p className="mt-2 text-sm text-neutral-500">
    Cerca un cliente per nome, cognome o numero di telefono.
  </p>

  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
    <input
      type="text"
      value={customerSearch}
      onChange={(e) => setCustomerSearch(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") searchCustomers();
      }}
      placeholder="Nome, cognome o telefono..."
      className="w-full rounded-lg border border-neutral-300 p-3 text-sm"
    />

    <button
      type="button"
      onClick={searchCustomers}
      disabled={customerLoading}
      className="rounded-lg bg-black px-6 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
    >
      {customerLoading ? "Ricerca..." : "Cerca"}
    </button>
  </div>

  {!selectedCustomer && (
    <div className="mt-5 space-y-3">
      {customers.map((customer) => (
        <button
          key={customer.id}
          type="button"
          onClick={async () => {
            setSelectedCustomer(customer);
            setSelectedCustomerIds(customer.ids ?? [customer.id]);
            await loadCustomerAppointments(customer.ids ?? [customer.id]);
            await loadCustomerPurchases(customer.ids ?? [customer.id]);
          }}
          className="w-full rounded-lg border border-neutral-200 p-4 text-left transition hover:bg-neutral-50"
        >
          <p className="font-semibold">
            {customer.first_name} {customer.last_name}
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            {customer.phone}
          </p>
        </button>
      ))}

      {!customerLoading &&
        customerSearch.trim() !== "" &&
        customers.length === 0 && (
          <p className="text-sm text-neutral-500">
            Nessun cliente trovato.
          </p>
        )}
    </div>
  )}


{selectedCustomer && (
  <div className="mt-6 rounded-xl border border-neutral-200 p-5">
    <h4 className="text-lg font-semibold">
      {selectedCustomer.first_name} {selectedCustomer.last_name}
    </h4>

    {!editingCustomer ? (
      <>
        <div className="mt-3 space-y-1 text-sm text-neutral-600">
          <p>Telefono: {selectedCustomer.phone}</p>
          <p>Email: {selectedCustomer.email || "Non disponibile"}</p>
        </div>

        <button
          type="button"
          onClick={startEditingCustomer}
          className="mt-4 rounded-lg bg-black px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
        >
          Modifica cliente
        </button>
      </>
    ) : (
      <div className="mt-4 space-y-3">
        <h5 className="font-semibold">Modifica dati cliente</h5>

        <input
          type="text"
          value={editCustomerFirstName}
          onChange={(e) => setEditCustomerFirstName(e.target.value)}
          placeholder="Nome"
          className="w-full rounded-lg border border-neutral-300 p-3 text-sm"
        />

        <input
          type="text"
          value={editCustomerLastName}
          onChange={(e) => setEditCustomerLastName(e.target.value)}
          placeholder="Cognome"
          className="w-full rounded-lg border border-neutral-300 p-3 text-sm"
        />

        <input
          type="tel"
          value={editCustomerPhone}
          onChange={(e) => setEditCustomerPhone(e.target.value)}
          placeholder="Telefono"
          className="w-full rounded-lg border border-neutral-300 p-3 text-sm"
        />

        <input
          type="email"
          value={editCustomerEmail}
          onChange={(e) => setEditCustomerEmail(e.target.value)}
          placeholder="Email"
          className="w-full rounded-lg border border-neutral-300 p-3 text-sm"
        />

        {customerMessage && (
          <p className="text-sm text-neutral-600">
            {customerMessage}
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={saveCustomerChanges}
            disabled={customerSaving}
            className="rounded-lg bg-black px-5 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
          >
            {customerSaving ? "Salvataggio..." : "Salva modifiche"}
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingCustomer(false);
              setCustomerMessage("");
            }}
            className="rounded-lg border border-neutral-300 px-5 py-3 text-sm font-medium hover:bg-neutral-100"
          >
            Annulla
          </button>
        </div>
      </div>
    )}

    <div className="mt-6 border-t border-neutral-200 pt-5">
      <div className="mb-4">
        <h5 className="text-lg font-semibold">Acquisti del cliente</h5>
        <p className="mt-1 text-sm text-neutral-500">Registra i prodotti acquistati e controlla il totale speso.</p>
      </div>

      <div className="mb-5 rounded-xl border border-neutral-200 p-4">
        <p className="text-sm text-neutral-500">Totale speso</p>
        <p className="mt-1 text-2xl font-semibold">
          {customerPurchases.reduce((total, purchase) => total + Number(purchase.amount || 0), 0).toLocaleString("it-IT", { style: "currency", currency: "EUR" })}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">Prodotto acquistato</label>
          <input type="text" value={purchaseProductName} onChange={(e) => setPurchaseProductName(e.target.value)} placeholder="Es. Montatura, lenti..." className="w-full rounded-lg border border-neutral-300 p-3 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Data acquisto</label>
          <input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className="w-full rounded-lg border border-neutral-300 p-3 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Importo pagato (€)</label>
          <input type="number" min="0" step="0.01" value={purchaseAmount} onChange={(e) => setPurchaseAmount(e.target.value)} placeholder="Es. 150,00" className="w-full rounded-lg border border-neutral-300 p-3 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Note (facoltative)</label>
          <input type="text" value={purchaseNotes} onChange={(e) => setPurchaseNotes(e.target.value)} placeholder="Note sull'acquisto..." className="w-full rounded-lg border border-neutral-300 p-3 text-sm" />
        </div>
      </div>

      <button type="button" onClick={addCustomerPurchase} disabled={purchaseSaving} className="mt-3 rounded-lg bg-black px-5 py-3 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50">
        {purchaseSaving ? "Salvataggio..." : "Registra acquisto"}
      </button>
      {purchaseMessage && <p className="mt-3 text-sm text-neutral-600">{purchaseMessage}</p>}

      <div className="mt-5">
        <h6 className="mb-3 font-semibold">Storico acquisti</h6>
        {purchaseLoading ? (
          <p className="py-3 text-sm text-neutral-500">Caricamento acquisti...</p>
        ) : customerPurchases.length === 0 ? (
          <p className="py-3 text-sm text-neutral-500">Nessun acquisto registrato.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-neutral-200">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-neutral-50 text-neutral-600">
                <tr>
                  <th className="px-4 py-3 font-medium">Data</th>
                  <th className="px-4 py-3 font-medium">Prodotto</th>
                  <th className="px-4 py-3 font-medium">Importo</th>
                  <th className="px-4 py-3 font-medium">Note</th>
                  <th className="px-4 py-3 font-medium">Azione</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {customerPurchases.map((purchase) => (
                  <tr key={purchase.id}>
                    <td className="whitespace-nowrap px-4 py-3">{new Date(`${purchase.purchase_date}T00:00:00`).toLocaleDateString("it-IT")}</td>
                    <td className="px-4 py-3">{purchase.product_name}</td>
                    <td className="whitespace-nowrap px-4 py-3">{Number(purchase.amount).toLocaleString("it-IT", { style: "currency", currency: "EUR" })}</td>
                    <td className="px-4 py-3">{purchase.notes || "—"}</td>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => deleteCustomerPurchase(purchase.id)} className="text-sm text-red-600 hover:underline">Elimina</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>

    <div className="mt-6 border-t border-neutral-200 pt-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h5 className="font-semibold text-lg">
            Cronologia appuntamenti
          </h5>
          <p className="mt-1 text-sm text-neutral-500">
            Appuntamenti ordinati dal più recente al più vecchio.
          </p>
        </div>

        <span className="w-fit rounded-full bg-neutral-100 px-3 py-1 text-sm font-medium">
          {customerAppointments.length} appuntamenti
        </span>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">Totale</p>
          <p className="mt-1 text-2xl font-semibold">{customerAppointmentStats.total}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">Completati</p>
          <p className="mt-1 text-2xl font-semibold">{customerAppointmentStats.completed}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">Annullati</p>
          <p className="mt-1 text-2xl font-semibold">{customerAppointmentStats.cancelled}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">Non presentati</p>
          <p className="mt-1 text-2xl font-semibold">{customerAppointmentStats.noShow}</p>
        </div>
        <div className="rounded-xl border border-neutral-200 p-4">
          <p className="text-xs text-neutral-500">Futuri</p>
          <p className="mt-1 text-2xl font-semibold">{customerAppointmentStats.future}</p>
        </div>
      </div>

      {customerHistoryLoading ? (
        <p className="py-5 text-sm text-neutral-500">
          Caricamento cronologia...
        </p>
      ) : customerAppointments.length === 0 ? (
        <p className="py-5 text-sm text-neutral-500">
          Nessun appuntamento trovato.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-neutral-200">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-neutral-50 text-neutral-600">
              <tr>
                <th className="px-4 py-3 font-medium">Data e ora</th>
                <th className="px-4 py-3 font-medium">Servizio</th>
                <th className="px-4 py-3 font-medium">Collaboratore</th>
                <th className="px-4 py-3 font-medium">Stato</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-neutral-100">
              {customerAppointments.map((appointment) => (
                <tr key={appointment.id} className="hover:bg-neutral-50">
                  <td className="whitespace-nowrap px-4 py-4 font-medium">
                    {new Date(appointment.starts_at).toLocaleString(
                      "it-IT",
                      {
                        dateStyle: "short",
                        timeStyle: "short",
                      }
                    )}
                  </td>

                  <td className="px-4 py-4">
                    {appointment.services?.name || "Non disponibile"}
                  </td>

                  <td className="px-4 py-4">
                    {appointment.staff?.name || "Non disponibile"}
                  </td>

                  <td className="px-4 py-4">
                    <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium">
                      {appointment.status === "pending"
                        ? "In attesa di conferma"
                        : appointment.status === "booked"
                          ? "Confermato"
                          : appointment.status === "completed"
                            ? "Completata"
                            : appointment.status === "cancelled"
                              ? "Annullato"
                              : appointment.status === "no_show"
                                ? "Non presentato"
                                : appointment.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

    <button
      type="button"
      onClick={() => {
        setSelectedCustomer(null);
        setSelectedCustomerIds([]);
        setCustomerAppointments([]);
        setCustomerPurchases([]);
        setPurchaseMessage("");
        setEditingCustomer(false);
        setCustomerMessage("");
      }}
      className="mt-5 rounded-lg border border-neutral-300 px-4 py-2.5 text-sm font-medium hover:bg-neutral-100"
    >
      Torna ai risultati della ricerca
    </button>
  </div>
)}



</section>


            <section className="mt-12 border-t border-neutral-200 pt-8">
              <h3 className="text-xl font-semibold">
                Gestione assenze e chiusure
              </h3>

              <p className="mt-2 text-sm text-neutral-500">
                Registra ferie, permessi, assenze dei collaboratori
                e chiusure del negozio.
              </p>

              <div className="mt-6 grid gap-5 rounded-xl border border-neutral-200 p-5">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Tipo di indisponibilità
                  </label>

                  <select
                    value={absenceMode}
                    onChange={(e) => {
                      setAbsenceMode(e.target.value);
                      setAbsenceStaff("");
                    }}
                    className="w-full rounded-lg border border-neutral-300 p-3"
                  >
                    <option value="staff">
                      Assenza collaboratore
                    </option>
                    <option value="closure">
                      Chiusura negozio
                    </option>
                  </select>
                </div>

                {absenceMode === "staff" && (
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Collaboratore
                    </label>

                    <select
                      value={absenceStaff}
                      onChange={(e) =>
                        setAbsenceStaff(e.target.value)
                      }
                      className="w-full rounded-lg border border-neutral-300 p-3"
                    >
                      <option value="">
                        Seleziona collaboratore
                      </option>

                      {staffList.map((person) => (
                        <option
                          key={person.id}
                          value={person.id}
                        >
                          {person.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Tipo di assenza
                  </label>

                  <select
                    value={absenceType}
                    onChange={(e) =>
                      setAbsenceType(e.target.value)
                    }
                    className="w-full rounded-lg border border-neutral-300 p-3"
                  >
                    <option value="full">
                      Giornata intera / più giorni
                    </option>
                    <option value="partial">
                      Fascia oraria
                    </option>
                  </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Data iniziale
                    </label>

                    <input
                      type="date"
                      value={absenceStart}
                      onChange={(e) => {
                        setAbsenceStart(e.target.value);

                        if (absenceType === "partial") {
                          setAbsenceEnd(e.target.value);
                        }
                      }}
                      className="w-full rounded-lg border border-neutral-300 p-3"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Data finale
                    </label>

                    <input
                      type="date"
                      value={absenceEnd}
                      min={absenceStart || undefined}
                      onChange={(e) =>
                        setAbsenceEnd(e.target.value)
                      }
                      className="w-full rounded-lg border border-neutral-300 p-3"
                    />
                  </div>
                </div>

                {absenceType === "partial" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Dalle ore
                      </label>

                      <input
                        type="time"
                        value={absenceStartTime}
                        onChange={(e) =>
                          setAbsenceStartTime(e.target.value)
                        }
                        className="w-full rounded-lg border border-neutral-300 p-3"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium">
                        Alle ore
                      </label>

                      <input
                        type="time"
                        value={absenceEndTime}
                        onChange={(e) =>
                          setAbsenceEndTime(e.target.value)
                        }
                        className="w-full rounded-lg border border-neutral-300 p-3"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Motivo (facoltativo)
                  </label>

                  <input
                    type="text"
                    value={absenceReason}
                    onChange={(e) =>
                      setAbsenceReason(e.target.value)
                    }
                    placeholder="Es. Ferie, permesso, festività..."
                    className="w-full rounded-lg border border-neutral-300 p-3"
                  />
                </div>

                {absenceMessage && (
                  <p className="text-sm text-neutral-700">
                    {absenceMessage}
                  </p>
                )}

                <button
                  type="button"
                  onClick={saveAbsence}
                  disabled={absenceLoading}
                  className="rounded-lg bg-black p-3 font-medium text-white disabled:opacity-50"
                >
                  {absenceLoading
                    ? "Salvataggio..."
                    : editingAbsenceId
                      ? "Salva modifiche"
                      : "Registra indisponibilità"}
                </button>

                {editingAbsenceId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAbsenceId("");
                      setAbsenceStaff("");
                      setAbsenceStart("");
                      setAbsenceEnd("");
                      setAbsenceReason("");
                      setAbsenceType("full");
                      setAbsenceMode("staff");
                      setAbsenceMessage("");
                    }}
                    className="text-sm underline"
                  >
                    Annulla modifica
                  </button>
                )}
              </div>

              <div className="mt-8">
                <h4 className="mb-4 text-lg font-semibold">
                  Indisponibilità registrate
                </h4>

                {absences.length === 0 ? (
                  <p className="text-sm text-neutral-500">
                    Nessuna assenza registrata.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {absences.map((absence: any) => (
                      <div
                        key={absence.id}
                        className="flex flex-col justify-between gap-3 rounded-lg border border-neutral-200 p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="font-medium">
                            {absence.staff_id
                              ? absence.staff?.name || "Collaboratore"
                              : "Chiusura negozio"}
                          </p>

                          <p className="mt-1 text-sm text-neutral-500">
                            {new Date(
                              absence.start_at
                            ).toLocaleString("it-IT")}
                            {" – "}
                            {new Date(
                              absence.end_at
                            ).toLocaleString("it-IT")}
                          </p>

                          {absence.reason && (
                            <p className="mt-1 text-sm text-neutral-500">
                              {absence.reason}
                            </p>
                          )}
                        </div>

                        <div className="flex gap-4">
                          <button
                            type="button"
                            onClick={() => editAbsence(absence)}
                            className="text-sm underline"
                          >
                            Modifica
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              deleteAbsence(absence.id)
                            }
                            className="text-sm text-red-600 underline"
                          >
                            Elimina
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          
{newAppointmentOpen && (
  <div
    className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
    onClick={() => {
      if (!newAppointmentSaving) setNewAppointmentOpen(false);
    }}
  >
    <div
      className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold">Aggiungi appuntamento</h3>
          <p className="mt-1 text-sm text-neutral-500">
            Inserisci i dati del cliente e scegli quando fissare l'appuntamento.
          </p>
        </div>
        <button
          type="button"
          disabled={newAppointmentSaving}
          onClick={() => setNewAppointmentOpen(false)}
          className="rounded-full px-3 py-2 text-xl hover:bg-neutral-100 disabled:opacity-50"
        >
          ×
        </button>
      </div>

      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Nome</label>
            <input
              type="text"
              value={newFirstName}
              onChange={(e) => setNewFirstName(e.target.value)}
              autoComplete="given-name"
              className="w-full rounded-lg border border-neutral-300 p-3"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Cognome</label>
            <input
              type="text"
              value={newLastName}
              onChange={(e) => setNewLastName(e.target.value)}
              autoComplete="family-name"
              className="w-full rounded-lg border border-neutral-300 p-3"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Telefono</label>
          <input
            type="tel"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            autoComplete="tel"
            className="w-full rounded-lg border border-neutral-300 p-3"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Email</label>
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            autoComplete="email"
            className="w-full rounded-lg border border-neutral-300 p-3"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Servizio</label>
          <select
            value={newService}
            onChange={(e) => {
              setNewService(e.target.value);
              setNewStaff("");
            }}
            className="w-full rounded-lg border border-neutral-300 bg-white p-3"
          >
            <option value="">Seleziona servizio</option>
            {bookingServices.map((item) => (
              <option key={item.name} value={item.name}>{item.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Collaboratore</label>
          <select
            value={newStaff}
            onChange={(e) => setNewStaff(e.target.value)}
            disabled={!newService}
            className="w-full rounded-lg border border-neutral-300 bg-white p-3 disabled:bg-neutral-100"
          >
            <option value="">Seleziona collaboratore</option>
            {(bookingServices.find((item) => item.name === newService)?.staff ?? []).map((person: string) => (
              <option key={person} value={person}>{person}</option>
            ))}
          </select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Data</label>
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              min={new Date(Date.now() + 24 * 60 * 60 * 1000).toLocaleDateString("en-CA")}
              max={new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toLocaleDateString("en-CA")}
              className="w-full rounded-lg border border-neutral-300 p-3"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Orario</label>
            <select
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              disabled={!newDate || !newStaff || !newService || newTimesLoading || newAvailableTimes.length === 0}
              className="w-full rounded-lg border border-neutral-300 bg-white p-3 disabled:bg-neutral-100"
            >
              <option value="">
                {newTimesLoading ? "Caricamento orari..." : !newDate || !newStaff || !newService ? "Seleziona servizio, collaboratore e data" : "Seleziona un orario disponibile"}
              </option>
              {newAvailableTimes.map((time) => (
                <option key={time} value={time}>{time}</option>
              ))}
            </select>
            {newDate && newStaff && newService && !newTimesLoading && newAvailableTimes.length === 0 && (
              <p className="mt-2 text-sm text-neutral-500">Nessun orario disponibile per questa combinazione.</p>
            )}
          </div>
        </div>

        <p className="text-xs text-neutral-500">
          Sono mostrati soltanto gli orari disponibili in base all'agenda, alle assenze e agli appuntamenti già registrati.
        </p>

        {newAppointmentMessage && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {newAppointmentMessage}
          </p>
        )}

        <button
          type="button"
          onClick={saveNewAppointment}
          disabled={newAppointmentSaving}
          className="w-full rounded-lg bg-black p-3 font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {newAppointmentSaving ? "Salvataggio..." : "Salva appuntamento"}
        </button>
        <button
          type="button"
          disabled={newAppointmentSaving}
          onClick={() => setNewAppointmentOpen(false)}
          className="w-full rounded-lg border border-neutral-300 p-3 font-medium hover:bg-neutral-100 disabled:opacity-50"
        >
          Annulla
        </button>
      </div>
    </div>
  </div>
)}

{selectedAppointment && (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    onClick={() => {
      setSelectedAppointment(null);
      setEditingAppointment(false);
      setAppointmentMessage("");
    }}
  >
    <div
      className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold">
            {editingAppointment
              ? "Modifica prenotazione"
              : "Dettagli prenotazione"}
          </h3>
          <p className="mt-1 text-sm text-neutral-500">
            {editingAppointment
              ? "Modifica data, orario e collaboratore"
              : "Informazioni sull'appuntamento"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedAppointment(null);
            setEditingAppointment(false);
            setAppointmentMessage("");
          }}
          className="rounded-full px-3 py-2 text-xl hover:bg-neutral-100"
        >
          ×
        </button>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl bg-neutral-50 p-4">
          <p className="text-xs text-neutral-500">CLIENTE</p>
          <p className="mt-1 text-lg font-semibold">
            {selectedAppointment.customers?.first_name}{" "}
            {selectedAppointment.customers?.last_name}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-neutral-500">TELEFONO</p>
            <p className="mt-1 font-medium">
              {selectedAppointment.customers?.phone || "Non disponibile"}
            </p>
          </div>

          <div>
            <p className="text-xs text-neutral-500">EMAIL</p>
            <p className="mt-1 break-all font-medium">
              {selectedAppointment.customers?.email || "Non disponibile"}
            </p>
          </div>
        </div>

        <div className="border-t border-neutral-200 pt-4">
          <p className="text-xs text-neutral-500">SERVIZIO</p>
          <p className="mt-1 font-medium">
            {selectedAppointment.services?.name || "Non disponibile"}
          </p>
        </div>

        {editingAppointment ? (
          <>
            <div>
              <label className="mb-2 block text-xs text-neutral-500">
                COLLABORATORE
              </label>
              <select
                value={editStaff}
                onChange={(e) => setEditStaff(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 p-3"
              >
                <option value="">Seleziona collaboratore</option>
                {staffList.map((person: any) => (
                  <option key={person.id} value={person.name}>
                    {person.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs text-neutral-500">
                DATA
              </label>
              <input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 p-3"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs text-neutral-500">
                ORARIO
              </label>
              <input
                type="time"
                value={editTime}
                onChange={(e) => setEditTime(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 p-3"
              />
            </div>

            <p className="text-xs text-neutral-500">
              Il sistema controllerà automaticamente disponibilità,
              assenze e sovrapposizioni prima di salvare.
            </p>

            {appointmentMessage && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {appointmentMessage}
              </div>
            )}

            <button
              type="button"
              onClick={saveAppointmentChanges}
              disabled={appointmentSaving}
              className="w-full rounded-lg bg-black p-3 font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {appointmentSaving
                ? "Salvataggio..."
                : "Salva modifiche"}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingAppointment(false);
                setAppointmentMessage("");
              }}
              className="w-full rounded-lg border border-neutral-300 p-3 font-medium transition hover:bg-neutral-100"
            >
              Annulla modifica
            </button>
          </>
        ) : (
          <>
            <div>
              <p className="text-xs text-neutral-500">COLLABORATORE</p>
              <p className="mt-1 font-medium">
                {selectedAppointment.staff?.name || "Non assegnato"}
              </p>
            </div>

            <div className="border-t border-neutral-200 pt-4">
              <p className="text-xs text-neutral-500">
                INIZIO APPUNTAMENTO
              </p>
              <p className="mt-1 font-medium">
                {formatDateTime(selectedAppointment.starts_at)}
              </p>
            </div>

            <div>
              <p className="text-xs text-neutral-500">
                FINE APPUNTAMENTO
              </p>
              <p className="mt-1 font-medium">
                {formatDateTime(selectedAppointment.ends_at)}
              </p>
            </div>

            <div>
              <p className="text-xs text-neutral-500">DURATA</p>
              <p className="mt-1 font-medium">
                {Math.round(
                  (new Date(selectedAppointment.ends_at).getTime() -
                    new Date(selectedAppointment.starts_at).getTime()) /
                    60000
                )}{" "}
                minuti
              </p>
            </div>

            
<div className="border-t border-neutral-200 pt-4">
  <p className="text-xs text-neutral-500">
    STATO PRENOTAZIONE
  </p>

  <p className="mt-1 font-medium">
    {selectedAppointment.status === "pending"
      ? "In attesa di conferma"
      : selectedAppointment.status === "booked"
        ? "Confermato"
        : selectedAppointment.status === "completed"
          ? "Completata"
          : selectedAppointment.status === "no_show"
            ? "Non presentato"
            : selectedAppointment.status === "cancelled"
              ? "Annullato"
              : "Non specificato"}
  </p>

  {selectedAppointment.status === "pending" && (
    <button
      type="button"
      onClick={() => updateAppointmentStatus("booked")}
      disabled={appointmentSaving}
      className="mt-3 w-full rounded-lg bg-emerald-600 p-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
    >
      Conferma prenotazione
    </button>
  )}

  {selectedAppointment.status === "booked" && (
    <div className="mt-3 space-y-2">
      <button
        type="button"
        onClick={() => updateAppointmentStatus("completed")}
        disabled={appointmentSaving}
        className="w-full rounded-lg bg-black p-2.5 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
      >
        Segna come completata
      </button>

      <button
        type="button"
        onClick={() => updateAppointmentStatus("no_show")}
        disabled={appointmentSaving}
        className="w-full rounded-lg border border-neutral-300 p-2.5 text-sm font-medium hover:bg-neutral-100 disabled:opacity-50"
      >
        Cliente non presentato
      </button>
    </div>
  )}
</div>


            {selectedAppointment.status === "booked" && (
  <button
    type="button"
    onClick={startEditingAppointment}
    className="w-full rounded-lg bg-black p-3 font-medium text-white transition hover:bg-neutral-800"
  >
    Modifica prenotazione
  </button>
)}

{["pending", "booked"].includes(selectedAppointment.status) && (
  <button
    type="button"
    onClick={cancelAppointment}
    disabled={appointmentSaving}
    className="w-full rounded-lg border border-red-300 p-3 font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
  >
    Annulla prenotazione
  </button>
)}

<button
  type="button"
  onClick={() => setSelectedAppointment(null)}
  className="w-full rounded-lg border border-neutral-300 p-3 font-medium transition hover:bg-neutral-100"
>
  Chiudi
</button>
          </>
        )}
      </div>
    </div>
  </div>
)}

        </div>
      </main>
    );
  }

  if (mfaStep === "enroll" || mfaStep === "verify") {
    return (
      <main className="min-h-screen bg-white px-6 py-12 text-black">
        <div className="mx-auto mt-12 max-w-md">
          <h1 className="text-center text-3xl font-semibold">Ottica Sorcetti</h1>
          <p className="mt-3 text-center text-sm text-neutral-500">Verifica in due passaggi</p>

          {mfaStep === "enroll" && (
            <div className="mt-8 space-y-4">
              <h2 className="text-lg font-semibold">Configura Google Authenticator</h2>
              <p className="text-sm text-neutral-600">
                {mfaQrCode
                  ? "Apri Google Authenticator su iPhone, premi Aggiungi codice e scansiona questo QR code."
                  : "Per proteggere il gestionale, devi associare Google Authenticator al tuo account."}
              </p>

              {mfaQrCode ? (
                <>
                  <div className="flex justify-center rounded-xl border border-neutral-200 p-4">
                    <img src={mfaQrCode} alt="QR code per Google Authenticator" className="h-56 w-56" />
                  </div>
                  <p className="text-xs text-neutral-500">
                    Se non riesci a scansionarlo, puoi inserire manualmente questa chiave nell'app:
                  </p>
                  <p className="break-all rounded-lg bg-neutral-100 p-3 font-mono text-sm">{mfaSecret}</p>
                  <label className="block text-sm font-medium" htmlFor="mfa-code-enroll">Codice a 6 cifre</label>
                  <input
                    id="mfa-code-enroll"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="w-full rounded-lg border border-neutral-300 p-3 text-center text-xl tracking-[0.3em]"
                    placeholder="000000"
                  />
                  <button type="button" onClick={verifyMfaCode} disabled={loading || mfaCode.length !== 6} className="w-full rounded-lg bg-black p-3 font-medium text-white disabled:opacity-50">
                    {loading ? "Verifica in corso..." : "Attiva Google Authenticator"}
                  </button>
                </>
              ) : (
                <button type="button" onClick={startMfaEnrollment} disabled={loading} className="w-full rounded-lg bg-black p-3 font-medium text-white disabled:opacity-50">
                  {loading ? "Generazione QR code..." : "Genera QR code"}
                </button>
              )}
            </div>
          )}

          {mfaStep === "verify" && (
            <div className="mt-8 space-y-4">
              <h2 className="text-lg font-semibold">Conferma accesso</h2>
              <p className="text-sm text-neutral-600">Apri Google Authenticator e inserisci il codice a 6 cifre associato a Ottica Sorcetti.</p>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="w-full rounded-lg border border-neutral-300 p-3 text-center text-xl tracking-[0.3em]"
                placeholder="000000"
              />
              <button type="button" onClick={verifyMfaCode} disabled={loading || mfaCode.length !== 6} className="w-full rounded-lg bg-black p-3 font-medium text-white disabled:opacity-50">
                {loading ? "Verifica in corso..." : "Verifica e accedi"}
              </button>
            </div>
          )}

          {message && <p className="mt-4 text-sm text-red-600">{message}</p>}
          <button type="button" onClick={handleLogout} className="mt-5 w-full rounded-lg border border-neutral-300 p-3 text-sm font-medium hover:bg-neutral-100">
            Esci
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white px-6 py-12 text-black">
      <div className="mx-auto mt-12 max-w-md">
        <h1 className="text-center text-3xl font-semibold">
          Ottica Sorcetti
        </h1>

        <p className="mt-3 text-center text-sm text-neutral-500">
          Accesso area amministratore
        </p>

        <form
          onSubmit={handleLogin}
          className="mt-10 space-y-5"
        >
          <div>
            <label className="mb-2 block text-sm">
              Email
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-neutral-300 p-3 outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm">
              Password
            </label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="w-full rounded-lg border border-neutral-300 p-3 pr-14 outline-none focus:border-black"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Nascondi password" : "Mostra password"}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 px-4 text-sm text-neutral-600 hover:text-black"
              >
                {showPassword ? "Nascondi" : "Mostra"}
              </button>
            </div>
          </div>

          {message && (
            <p className="text-sm text-red-600">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-black p-3 font-medium text-white disabled:opacity-50"
          >
            {loading ? "Accesso in corso..." : "Accedi"}
          </button>

          <button
            type="button"
            onClick={sendPasswordReset}
            disabled={loading}
            className="w-full text-center text-sm text-neutral-600 underline underline-offset-4 hover:text-black disabled:opacity-50"
          >
            Password dimenticata?
          </button>
        </form>
      </div>
    </main>
  );
}
