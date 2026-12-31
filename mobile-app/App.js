import React, { useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, Pressable, View, TextInput, Alert, BackHandler, Linking, ImageBackground, Image } from "react-native";

const GOLD = "#d7b45a";
const DAILY_CAPACITY = 20;
const RESERVATIONS_KEY = "tovery.demo.reservations";
const SETTINGS_KEY = "tovery.demo.settings";
const services = [
  { id: "coupe", name: "Coupe signature", duration: "30 min", image: "https://images.unsplash.com/photo-1590571420194-66d9c0cf4475?auto=format&fit=crop&w=500&q=80" },
  { id: "barbe", name: "Taille de barbe", duration: "20 min", image: "https://images.unsplash.com/photo-1588349297539-6915a426001e?auto=format&fit=crop&w=500&q=80" },
  { id: "duo", name: "Coupe & barbe", duration: "50 min", image: "https://images.unsplash.com/photo-1635531955929-91958b3b33ea?auto=format&fit=crop&w=500&q=80" },
  { id: "beaute", name: "Soin beauté", duration: "45 min", image: "https://images.unsplash.com/photo-1590571420194-66d9c0cf4475?auto=format&fit=crop&w=500&q=80" }
];
const providers = [
  { name: "M-Pesa", logo: "https://safaricom-staging.scanad.com/corporate-upgrade/images/lifeimages/M-PESA-logo-2.png" },
  { name: "Orange Money", logo: "https://nyesigiso.com/app/uploads/2025/10/Orange_Money-1024x683.png" },
  { name: "Airtel Money", logo: "https://jacktembo.github.io/PaymentAssets/img/AIRTEL%20MONEY-p-500.png" },
  { name: "Afrimoney", logo: "https://pbs.twimg.com/profile_images/1834585432111136768/KdqVOYmu_400x400.jpg" }
];
 function lastBookingTime(date) {
  if (date.getDay() === 5) return "20:30";
  if (date.getDay() === 6) return "21:00";
  return "19:30";
}

function dayLabel(date) {
  return date.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
}
function getDays() {
  const result = [];
  for (let i = 0; result.length < 21; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    result.push({ date: d, closed: d.getDay() === 0 });
  }
  return result;
}

export default function App() {
  const days = useMemo(getDays, []);
  const [service, setService] = useState("coupe");
  const [day, setDay] = useState(days.findIndex(d => !d.closed));
  const [activeCounts, setActiveCounts] = useState(() => days.map((d, i) => i === 0 ? 19 : 0));
  const [reservedSlots, setReservedSlots] = useState([]);
  const [time, setTime] = useState("");
  const [provider, setProvider] = useState("M-Pesa");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [rescheduled, setRescheduled] = useState(false);
  const [code, setCode] = useState("");
  const [savedReservations, setSavedReservations] = useState([]);
  const [showReservations, setShowReservations] = useState(false);
  const [showSalon, setShowSalon] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [role, setRole] = useState(null);
  const [adminView, setAdminView] = useState("dashboard");
  const [prices, setPrices] = useState({ coupe: "", barbe: "", duo: "", beaute: "" });
  const [salonProfile, setSalonProfile] = useState({
    phone: "0991254990",
    address: "12e Rue, n° 672A, Limete Résidentiel, Kinshasa",
    hours: "Lun–jeu 07:30–20:30 · Ven 07:30–21:30 · Sam 07:30–22:00 · Dim fermé"
  });
  const adminBookings = savedReservations.filter(item => ["Confirmée", "Reportée", "Changement demandé"].includes(item.status));

  useEffect(() => {
    AsyncStorage.getItem(RESERVATIONS_KEY).then(raw => {
      if (raw) setSavedReservations(JSON.parse(raw));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(SETTINGS_KEY).then(raw => {
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.prices) setPrices(saved.prices);
      if (saved.salonProfile) setSalonProfile(saved.salonProfile);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!role) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (role === "client" && (showReservations || showSalon || showGallery)) { setShowReservations(false); setShowSalon(false); setShowGallery(false); }
      else {
        setRole(null);
        setShowReservations(false);
      }
      return true;
    });
    return () => subscription.remove();
  }, [role, showReservations, showSalon, showGallery]);

  async function saveReservations(next) {
    setSavedReservations(next);
    try {
      await AsyncStorage.setItem(RESERVATIONS_KEY, JSON.stringify(next));
    } catch {
      Alert.alert("Enregistrement impossible", "La réservation ne peut pas être gardée sur cet appareil.");
    }
  }

  async function saveProSettings() {
    const settings = { prices, salonProfile };
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      Alert.alert("Réglages enregistrés", "Ces réglages sont gardés sur cet appareil pour la démo.");
    } catch {
      Alert.alert("Enregistrement impossible", "Les réglages n’ont pas pu être enregistrés.");
    }
  }

  async function updateBookingStatus(item, status) {
    const bookingDate = new Date(item.date);
    const dayIndex = days.findIndex(d => d.date.toDateString() === bookingDate.toDateString());
    const key = bookingDate.toDateString() + "|" + item.time;
    if (status === "Annulée") {
      if (dayIndex >= 0) setActiveCounts(counts => counts.map((count, idx) => idx === dayIndex ? Math.max(0, count - 1) : count));
      setReservedSlots(slots => slots.filter(slot => slot !== key));
    }
    await saveReservations(savedReservations.map(booking => booking.code === item.code ? { ...booking, status } : booking));
  }

  function addToCalendar() {
    const start = new Date(days[day].date);
    const [hour, minute] = time.split(":").map(Number);
    start.setHours(hour, minute, 0, 0);
    const selectedService = services.find(item => item.id === service);
    const durationMinutes = Number.parseInt(selectedService?.duration || "30", 10);
    const end = new Date(start.getTime() + durationMinutes * 60000);
    const stamp = date => {
      const pad = value => String(value).padStart(2, "0");
      return date.getFullYear() + pad(date.getMonth() + 1) + pad(date.getDate()) + "T" + pad(date.getHours()) + pad(date.getMinutes()) + "00";
    };
    const details = "Code Tovery : " + code + " · " + selectedService?.name + " · " + phone;
    const url = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("TOVERY · " + selectedService?.name) + "&dates=" + stamp(start) + "/" + stamp(end) + "&details=" + encodeURIComponent(details) + "&location=" + encodeURIComponent(salonProfile.address) + "&ctz=Africa/Kinshasa";
    Linking.openURL(url).catch(() => Alert.alert("Calendrier indisponible", "Ouvre ce rendez-vous depuis le navigateur de ton téléphone."));
  }

  async function confirmDemo() {
    if (!name.trim() || phone.trim().length < 9 || !time) {
      Alert.alert("Il manque une information", "Ajoute ton nom, ton numéro et choisis une heure.");
      return;
    }
    const selectedDay = days[day];
    const formattedTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
    const isToday = selectedDay.date.toDateString() === new Date().toDateString();
    const currentTime = new Date().toTimeString().slice(0, 5);
    if (selectedDay.closed || !formattedTime || time < "07:30" || time > lastBookingTime(selectedDay.date) || (isToday && time <= currentTime)) {
      Alert.alert("Heure non disponible", `Saisis une heure valide entre 07:30 et ${lastBookingTime(selectedDay.date)}.`);
      return;
    }
    const slotKey = selectedDay.date.toDateString() + "|" + time;
    if (reservedSlots.includes(slotKey)) {
      Alert.alert("Heure déjà réservée", "Une autre personne a déjà réservé cette date et cette heure. Choisis une autre heure.");
      return;
    }
    if (activeCounts[day] >= DAILY_CAPACITY) {
      Alert.alert("Créneau complet", "Les 20 places sont prises. Choisis un autre jour.");
      return;
    }
    setActiveCounts(counts => counts.map((count, idx) => idx === day ? count + 1 : count));
    setReservedSlots(slots => [...slots, slotKey]);
    const reservationCode = "TOV-" + Math.floor(100000 + Math.random() * 900000);
    const booking = { code: reservationCode, name: name.trim(), phone: phone.trim(), service: services.find(item => item.id === service)?.name, price: prices[service] || "À confirmer", date: selectedDay.date.toISOString(), time, provider, paymentStatus: "Démo", status: "Confirmée" };
    await saveReservations([booking, ...savedReservations]);
    setCode(reservationCode);
    setConfirmed(true);
  }
  async function markServed(item) {
    const bookingDate = new Date(item.date);
    const dayIndex = days.findIndex(d => d.date.toDateString() === bookingDate.toDateString());
    const key = bookingDate.toDateString() + "|" + item.time;
    if (dayIndex >= 0) setActiveCounts(counts => counts.map((count, idx) => idx === dayIndex ? Math.max(0, count - 1) : count));
    setReservedSlots(slots => slots.filter(slot => slot !== key));
    await saveReservations(savedReservations.map(booking => booking.code === item.code ? { ...booking, status: "Terminée" } : booking));
  }
  function reset() {
    setConfirmed(false);
    setRescheduled(false);
    setTime("");
    setCode("");
  }
  async function reportNextWeek() {
    const nextDate = new Date(days[day].date);
    nextDate.setDate(nextDate.getDate() + 7);
    const nextIndex = days.findIndex(d => d.date.toDateString() === nextDate.toDateString());
    const currentKey = days[day].date.toDateString() + "|" + time;
    const nextKey = nextIndex >= 0 ? days[nextIndex].date.toDateString() + "|" + time : "";
    if (nextIndex < 0 || days[nextIndex].closed || activeCounts[nextIndex] >= DAILY_CAPACITY || reservedSlots.includes(nextKey)) {
      setActiveCounts(counts => counts.map((count, idx) => idx === day ? Math.max(0, count - 1) : count));
      setReservedSlots(slots => slots.filter(slot => slot !== currentKey));
      await saveReservations(savedReservations.map(item => item.code === code ? { ...item, status: "Annulée" } : item));
      setConfirmed(false);
      setTime("");
      setCode("");
      Alert.alert("Créneau libéré", "Le créneau est libéré. Le même horaire la semaine prochaine est complet; le client devra choisir un autre créneau.");
      return;
    }
    setActiveCounts(counts => counts.map((count, idx) => idx === day ? Math.max(0, count - 1) : idx === nextIndex ? count + 1 : count));
    setReservedSlots(slots => [...slots.filter(slot => slot !== currentKey), nextKey]);
    setDay(nextIndex);
    setRescheduled(true);
    await saveReservations(savedReservations.map(item => item.code === code ? { ...item, date: nextDate.toISOString(), status: "Reportée" } : item));
    Alert.alert("Rendez-vous reporté", "Même jour et même heure la semaine prochaine. L’ancien créneau est libéré.");
  }
  async function finishAppointment() {
    const completedKey = days[day].date.toDateString() + "|" + time;
    setActiveCounts(counts => counts.map((count, idx) => idx === day ? Math.max(0, count - 1) : count));
    setReservedSlots(slots => slots.filter(slot => slot !== completedKey));
    await saveReservations(savedReservations.map(item => item.code === code ? { ...item, status: "Terminée" } : item));
    setConfirmed(false);
    setRescheduled(false);
    setTime("");
    setCode("");
    Alert.alert("Place libérée", "Tovery a terminé ce rendez-vous. Une place est de nouveau disponible pour ce jour.");
  }

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#090909" />
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <View style={s.top}>
          <View style={s.logo}><Text style={s.logoT}>T</Text></View>
          <View style={{ flex: 1 }}><Text style={s.brand}>TOVERY</Text><Text style={s.subbrand}>BARBER & BEAUTY · KINSHASA</Text></View>
          {role ? <Pressable accessibilityRole="button" accessibilityLabel="Retour" style={s.headerBack} onPress={() => {
            if (role === "client" && (showReservations || showSalon || showGallery)) { setShowReservations(false); setShowSalon(false); setShowGallery(false); }
            else { setRole(null); setShowReservations(false); }
          }}><Text style={s.headerBackText}>RETOUR</Text></Pressable> : null}
          <View style={s.demoPill}><Text style={s.demoText}>DÉMO</Text></View>
        </View>

        {!role ? (
          <View>
            <ImageBackground source={{ uri: services[0].image }} style={s.welcomeHero} imageStyle={s.heroImage}>
              <View style={s.heroShade}><Text style={s.heroEyebrow}>BARBER & BEAUTY · KINSHASA</Text><Text style={s.heroTitle}>L’allure se travaille.</Text><Text style={s.heroCopy}>Un geste précis. Une présence affirmée.</Text></View>
            </ImageBackground>
            <Text style={s.kicker}>TOVERY · RÉSERVATION</Text>
            <Text style={s.title}>Bienvenue.</Text>
            <Text style={s.intro}>Choisis ton espace pour continuer.</Text>
            <Pressable style={s.roleCard} onPress={() => { setRole("client"); setShowReservations(false); setShowSalon(false); setShowGallery(false); }}>
              <Text style={s.roleEyebrow}>POUR LES CLIENTS</Text>
              <Text style={s.roleTitle}>Réserver un rendez-vous</Text>
              <Text style={s.roleCopy}>Choisir un service, une date et garder son code.</Text>
            </Pressable>
            <Pressable style={s.roleCard} onPress={() => setRole("admin")}>
              <Text style={s.roleEyebrow}>ESPACE RÉSERVÉ AU SALON</Text>
              <Text style={s.roleTitle}>Accès Tovery</Text>
              <Text style={s.roleCopy}>Gérer les rendez-vous et libérer les places.</Text>
            </Pressable>
            <View style={s.notice}><Text style={s.noticeText}>Démo uniquement. L’accès admin sera protégé par un compte dans la version officielle.</Text></View>
          </View>
        ) : role === "admin" ? (
          <View>
            <Text style={s.kicker}>ESPACE TOVERY</Text>
            <Text style={s.title}>Gestion du salon</Text>
            <View style={s.tabs}>
              <Pressable onPress={() => setAdminView("dashboard")} style={[s.tab, adminView === "dashboard" && s.tabOn]}><Text style={[s.tabText, adminView === "dashboard" && s.tabTextOn]}>ACCUEIL</Text></Pressable>
              <Pressable onPress={() => setAdminView("calendar")} style={[s.tab, adminView === "calendar" && s.tabOn]}><Text style={[s.tabText, adminView === "calendar" && s.tabTextOn]}>AGENDA</Text></Pressable>
              <Pressable onPress={() => setAdminView("settings")} style={[s.tab, adminView === "settings" && s.tabOn]}><Text style={[s.tabText, adminView === "settings" && s.tabTextOn]}>RÉGLAGES</Text></Pressable>
            </View>
            {adminView === "dashboard" ? (
              <>
                <View style={s.adminSummary}><Text style={s.adminSummaryLabel}>CAPACITÉ DU JOUR · DÉMO</Text><Text style={s.adminSummaryValue}>{activeCounts[0]}/20 places occupées</Text><Text style={s.adminSummaryLabel}>RENDEZ-VOUS ACTIFS</Text><Text style={s.adminSummaryValue}>{adminBookings.length} à traiter</Text></View>
                <Text style={s.sectionTitle}>Prochains rendez-vous</Text>
                {adminBookings.length === 0 ? <Text style={s.helper}>Les réservations apparaîtront ici dès qu’un client en ajoute une sur cet appareil.</Text> : adminBookings.map(item => (
                  <View key={item.code} style={s.savedCard}>
                    <Text style={s.savedCode}>{item.time}</Text>
                    <Text style={s.savedLine}>{item.name} · {item.phone || "Téléphone non renseigné"}</Text>
                    <Text style={s.savedLine}>{item.service} · {item.price || "Prix à confirmer"}</Text>
                    <Text style={s.savedLine}>{dayLabel(new Date(item.date))} · {item.code}</Text>
                    <Text style={s.savedStatus}>PAIEMENT · {item.provider} · {item.paymentStatus || "DÉMO"}</Text>
                    <Pressable style={s.adminAction} onPress={() => Alert.alert("Rappel simulé", "Un rappel serait envoyé à " + item.phone + ". Configure SMS ou WhatsApp pour l’envoi réel.")}><Text style={s.adminActionText}>SIMULER LE RAPPEL CLIENT</Text></Pressable>
                    <Pressable style={s.adminAction} onPress={() => markServed(item)}><Text style={s.adminActionText}>MARQUER SERVI ET LIBÉRER LA PLACE</Text></Pressable>
                  </View>
                ))}
                <View style={s.notice}><Text style={s.noticeText}>La connexion au compte admin, les paiements et les rappels réels nécessitent un serveur et les accès du salon.</Text></View>
              </>
            ) : adminView === "calendar" ? (
              <>
                <Text style={s.sectionTitle}>Agenda · 21 jours</Text>
                <Text style={s.helper}>Vue des rendez-vous enregistrés dans la démo. Les réservations réelles seront synchronisées après connexion à une base en ligne.</Text>
                {days.map((d, idx) => {
                  const dayBookings = adminBookings.filter(item => new Date(item.date).toDateString() === d.date.toDateString());
                  return <View key={idx} style={s.calendarDay}><Text style={s.calendarDate}>{dayLabel(d.date)} · {dayBookings.length}/20</Text>
                    {dayBookings.length === 0 ? <Text style={s.calendarEmpty}>{d.closed ? "Salon fermé" : "Aucun rendez-vous"}</Text> : dayBookings.map(item => <Text key={item.code} style={s.savedLine}>{item.time} · {item.name} · {item.service}</Text>)}
                  </View>;
                })}
              </>
            ) : (
              <>
                <Text style={s.sectionTitle}>Services et tarifs</Text>
                <Text style={s.helper}>Saisis les prix validés par le salon. Laisse vide si le tarif n’est pas encore fixé.</Text>
                {services.map(item => <View key={item.id}><Text style={s.settingLabel}>{item.name} ({item.duration})</Text><TextInput value={prices[item.id]} onChangeText={value => setPrices(current => ({ ...current, [item.id]: value }))} placeholder="Prix en CDF, ex. 15000" placeholderTextColor="#777" keyboardType="numeric" style={s.input} /></View>)}
                <Text style={s.sectionTitle}>Profil du salon</Text>
                <Text style={s.settingLabel}>Téléphone</Text><TextInput value={salonProfile.phone} onChangeText={value => setSalonProfile(current => ({ ...current, phone: value }))} keyboardType="phone-pad" style={s.input} />
                <Text style={s.settingLabel}>Adresse</Text><TextInput value={salonProfile.address} onChangeText={value => setSalonProfile(current => ({ ...current, address: value }))} style={s.input} />
                <Text style={s.settingLabel}>Horaires</Text><TextInput value={salonProfile.hours} onChangeText={value => setSalonProfile(current => ({ ...current, hours: value }))} multiline style={[s.input, { height: 76, paddingTop: 12 }]} />
                <Pressable style={s.button} onPress={saveProSettings}><Text style={s.buttonText}>ENREGISTRER LES RÉGLAGES</Text></Pressable>
                <View style={s.notice}><Text style={s.noticeText}>Les paiements et rappels SMS/WhatsApp restent en mode démo. N’entre pas de secret de paiement ici.</Text></View>
              </>
            )}
          </View>
        ) : (
          <>
            <View style={s.tabs}>
              <Pressable onPress={() => { setShowReservations(false); setShowSalon(false); setShowGallery(false); }} style={[s.tab, !showReservations && !showSalon && !showGallery && s.tabOn]}><Text style={[s.tabText, !showReservations && !showSalon && !showGallery && s.tabTextOn]}>RÉSERVER</Text></Pressable>
              <Pressable onPress={() => { setShowReservations(true); setShowSalon(false); setShowGallery(false); }} style={[s.tab, showReservations && !showSalon && !showGallery && s.tabOn]}><Text style={[s.tabText, showReservations && !showSalon && !showGallery && s.tabTextOn]}>MES RDV</Text></Pressable>
              <Pressable onPress={() => { setShowGallery(true); setShowReservations(false); setShowSalon(false); }} style={[s.tab, showGallery && s.tabOn]}><Text style={[s.tabText, showGallery && s.tabTextOn]}>GALERIE</Text></Pressable>
              <Pressable onPress={() => { setShowSalon(true); setShowReservations(false); setShowGallery(false); }} style={[s.tab, showSalon && s.tabOn]}><Text style={[s.tabText, showSalon && s.tabTextOn]}>SALON</Text></Pressable>
            </View>
            <Pressable style={s.switchRole} onPress={() => { setRole(null); setShowReservations(false); setShowSalon(false); setShowGallery(false); }}><Text style={s.switchRoleText}>QUITTER L’ESPACE CLIENT</Text></Pressable>
            {showGallery ? (
              <View>
                <Text style={s.kicker}>INSPIRATIONS TOVERY</Text>
                <Text style={s.title}>Nos prestations.</Text>
                <Text style={s.intro}>Choisis un style pour continuer ta réservation. Les photos sont des visuels de démonstration.</Text>
                <View style={s.galleryGrid}>
                  {services.map(item => (
                    <Pressable key={item.id} accessibilityRole="button" onPress={() => { setService(item.id); setShowGallery(false); setShowReservations(false); setShowSalon(false); }} style={s.galleryCard}>
                      <ImageBackground source={{ uri: item.image }} style={s.galleryImage} imageStyle={s.galleryImageInner}>
                        <View style={s.galleryShade}><Text style={s.galleryName}>{item.name}</Text><Text style={s.galleryMeta}>{item.duration} · {prices[item.id] ? prices[item.id] + " CDF" : "tarif sur demande"}</Text><Text style={s.galleryCta}>CHOISIR CE SERVICE</Text></View>
                      </ImageBackground>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : showSalon ? (
              <View>
                <Text style={s.kicker}>TOVERY · KINSHASA</Text><Text style={s.title}>Le salon</Text>
                <View style={s.adminSummary}><Text style={s.adminSummaryLabel}>ADRESSE</Text><Text style={s.adminSummaryValue}>{salonProfile.address}</Text><Text style={s.adminSummaryLabel}>TÉLÉPHONE</Text><Pressable onPress={() => Linking.openURL("tel:" + salonProfile.phone)}><Text style={s.adminSummaryValue}>{salonProfile.phone} · APPELER</Text></Pressable><Text style={s.adminSummaryLabel}>HORAIRES</Text><Text style={s.adminSummaryValue}>{salonProfile.hours}</Text></View>
                <Pressable style={s.button} onPress={() => Linking.openURL("https://maps.google.com/?q=" + encodeURIComponent(salonProfile.address))}><Text style={s.buttonText}>VOIR L’ITINÉRAIRE</Text></Pressable>
                <View style={s.notice}><Text style={s.noticeText}>Paiement sécurisé et notifications automatiques : intégration à activer avec les comptes officiels du salon.</Text></View>
              </View>
            ) : showReservations ? (
          <View>
            <Text style={s.kicker}>PREUVES DE RÉSERVATION</Text>
            <Text style={s.sectionTitle}>Mes rendez-vous</Text>
            {savedReservations.length === 0 ? <Text style={s.helper}>Aucune réservation enregistrée sur cet appareil.</Text> : savedReservations.map(item => (
              <View key={item.code} style={s.savedCard}>
                <Text style={s.codeLabel}>CODE DE RÉSERVATION</Text><Text style={s.savedCode}>{item.code}</Text>
                <Text style={s.savedLine}>{item.service}</Text>
                <Text style={s.savedLine}>{dayLabel(new Date(item.date))} · {item.time}</Text>
                <Text style={s.savedLine}>{item.provider} · paiement de démo</Text>
                <Text style={s.savedStatus}>STATUT · {item.status.toUpperCase()}</Text>
                {["Confirmée", "Reportée"].includes(item.status) ? <View style={s.clientActions}>
                  <Pressable style={s.smallAction} onPress={() => Alert.alert("Annuler le rendez-vous ?", "La place sera libérée dans la démo.", [{ text: "Garder", style: "cancel" }, { text: "Annuler", style: "destructive", onPress: () => updateBookingStatus(item, "Annulée") }])}><Text style={s.smallActionText}>ANNULER</Text></Pressable>
                  <Pressable style={s.smallAction} onPress={() => updateBookingStatus(item, "Changement demandé")}><Text style={s.smallActionText}>DEMANDER UN AUTRE HORAIRE</Text></Pressable>
                </View> : null}
              </View>
            ))}
            <View style={s.notice}><Text style={s.noticeText}>La démo garde ces informations sur ce téléphone. Le paiement affiché est simulé.</Text></View>
          </View>
        ) : confirmed ? (
          <View style={s.success}>
            <View style={s.confirmBanner}><Text style={s.confirmEyebrow}>TOVERY · TON RENDEZ-VOUS</Text><Text style={s.confirmTitle}>C’est réservé.</Text><Text style={s.confirmCopy}>Garde ton code et présente-le au salon.</Text></View>
            <Text style={s.kicker}>RENDEZ-VOUS CONFIRMÉ</Text>
            <Text style={s.check}>✓</Text>
            <Text style={s.successTitle}>C’est réservé, {name.split(" ")[0]}.</Text>
            <Text style={s.successCopy}>{rescheduled ? "Rendez-vous reporté au même jour et à la même heure la semaine prochaine." : "Voici ton code à présenter au salon."}</Text>
            <View style={s.codeBox}><Text style={s.codeLabel}>CODE DE VALIDATION</Text><Text style={s.code}>{code}</Text></View>
            <View style={s.receipt}>
              <Text style={s.receiptLine}>{services.find(x => x.id === service)?.name} · {prices[service] ? prices[service] + " CDF" : "prix à confirmer"}</Text>
              <Text style={s.receiptLine}>{dayLabel(days[day].date)} · {time}</Text>
              <Text style={s.receiptLine}>{provider} · paiement simulé</Text>
            </View>
            <Pressable style={s.calendarButton} onPress={addToCalendar}><Text style={s.calendarButtonText}>AJOUTER AU CALENDRIER</Text></Pressable>
            <View style={s.notice}><Text style={s.noticeText}>Aucun paiement réel n’a été effectué. La notification de Tovery et le SMS sont simulés dans cette démo.</Text></View>
            <Pressable style={s.button} onPress={rescheduled ? finishAppointment : reportNextWeek}><Text style={s.buttonText}>{rescheduled ? "SIMULER LA FIN DU RENDEZ-VOUS" : "SIMULER L’ABSENCE ET REPORTER"}</Text></Pressable>
            <Text style={s.helper}>{rescheduled ? "Tovery marque le service terminé pour libérer cette place." : "Après l’heure du rendez-vous, le créneau est reporté la semaine suivante à la même heure. La place actuelle est libérée."}</Text>
            <Pressable style={s.secondaryButton} onPress={reset}><Text style={s.secondaryButtonText}>TESTER UNE AUTRE RÉSERVATION</Text></Pressable>
          </View>
        ) : (
          <>
            <ImageBackground source={{ uri: services.find(item => item.id === service)?.image }} style={s.bookingHero} imageStyle={s.heroImage}>
              <View style={s.heroShade}><Text style={s.heroEyebrow}>TOVERY · LIMETE</Text><Text style={s.heroTitle}>Votre moment. Votre style.</Text><Text style={s.heroCopy}>Réserve ta prochaine expérience.</Text></View>
            </ImageBackground>
            <Text style={s.kicker}>RÉSERVATION EN LIGNE</Text>
            <Text style={s.title}>Votre moment.{ "\n" }Votre style.</Text>
            <Text style={s.intro}>Choisis ton service et un créneau chez Tovery, à Limete Résidentiel.</Text>

            <View style={s.sectionHead}><Text style={s.sectionNo}>01</Text><Text style={s.sectionTitle}>Choisir un service</Text></View>
            {services.map(item => (
              <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: service === item.id }} onPress={() => setService(item.id)} style={[s.service, service === item.id && s.selected]}>
                <ImageBackground source={{ uri: item.image }} style={s.serviceImage} imageStyle={s.serviceImageInner} />
                <View style={[s.radio, service === item.id && s.radioOn]}>{service === item.id && <View style={s.radioDot} />}</View>
                <View style={{ flex: 1 }}><Text style={s.serviceName}>{item.name}</Text><Text style={s.serviceMeta}>{item.duration} · {prices[item.id] ? prices[item.id] + " CDF" : "tarif à confirmer"}</Text></View>
                
              </Pressable>
            ))}

            <View style={s.sectionHead}><Text style={s.sectionNo}>02</Text><Text style={s.sectionTitle}>Date et heure</Text></View>
            <Text style={s.helper}>{activeCounts[day]}/20 places prises. Réservation possible jusqu’à {lastBookingTime(days[day].date)}. Le dimanche, le salon est fermé.</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.days}>
              {days.map((d, idx) => (
                <Pressable disabled={d.closed || activeCounts[idx] >= DAILY_CAPACITY} key={idx} onPress={() => { setDay(idx); setTime(""); }} style={[s.day, day === idx && s.dayOn, (d.closed || activeCounts[idx] >= DAILY_CAPACITY) && s.dayFull]}>
                  <Text style={[s.dayText, day === idx && s.dayTextOn]}>{dayLabel(d.date)}</Text>
                  <Text style={[s.dayStatus, day === idx && s.dayTextOn]}>{d.closed ? "FERMÉ" : activeCounts[idx] >= DAILY_CAPACITY ? "COMPLET" : idx === 0 ? `${activeCounts[idx]}/20` : "OUVERT"}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={s.helper}>Saisis toi-même l’heure au format HH:MM, entre 07:30 et {lastBookingTime(days[day].date)}. Chaque heure ne peut être réservée qu’une fois.</Text>
            <TextInput value={time} onChangeText={value => setTime(value.replace(/[^0-9:]/g, "").slice(0, 5))} placeholder="Ex. 18:45" placeholderTextColor="#777" keyboardType="numbers-and-punctuation" maxLength={5} style={s.input} />

            <View style={s.sectionHead}><Text style={s.sectionNo}>03</Text><Text style={s.sectionTitle}>Tes coordonnées</Text></View>
            <TextInput value={name} onChangeText={setName} placeholder="Nom complet" placeholderTextColor="#777" style={s.input} />
            <TextInput value={phone} onChangeText={setPhone} placeholder="Téléphone (+243…)" placeholderTextColor="#777" keyboardType="phone-pad" style={s.input} />

            <View style={s.sectionHead}><Text style={s.sectionNo}>04</Text><Text style={s.sectionTitle}>Moyen de paiement</Text></View>
            <Text style={s.helper}>Choisis un opérateur pour voir le parcours de paiement simulé.</Text>
            <View style={s.providerGrid}>
              {providers.map(p => <Pressable key={p.name} accessibilityRole="button" accessibilityState={{ selected: provider === p.name }} onPress={() => setProvider(p.name)} style={[s.provider, provider === p.name && s.providerOn]}><View style={s.providerLogoWrap}><Image source={{ uri: p.logo }} style={s.providerLogo} resizeMode="contain" /></View><Text style={[s.providerText, provider === p.name && s.providerTextOn]}>{p.name}</Text></Pressable>)}
            </View>
            <View style={s.notice}><Text style={s.noticeText}>DÉMO — Aucun débit réel. Le tarif sera ajouté après validation des prix du salon.</Text></View>
            <Pressable style={s.button} onPress={confirmDemo}><Text style={s.buttonText}>SIMULER LE PAIEMENT ET RÉSERVER</Text></Pressable>
            <Text style={s.foot}>Tovery · 12e Rue, n° 672A · Limete Résidentiel</Text>
          </>
          )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#090909" },
  page: { paddingHorizontal: 22, paddingBottom: 42 },
  top: { height: 68, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: "#292929", marginBottom: 15 },
  tabs: { flexDirection: "row", gap: 8, marginBottom: 24 },
  tab: { flex: 1, minHeight: 38, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#333", borderRadius: 8, paddingHorizontal: 5 },
  tabOn: { borderColor: GOLD, backgroundColor: "#17150e" },
  tabText: { color: "#999", fontSize: 8, fontWeight: "700", letterSpacing: 0.1 },
  tabTextOn: { color: GOLD },
  roleCard: { padding: 18, marginTop: 13, borderWidth: 1, borderColor: "#4b4228", borderRadius: 12, backgroundColor: "#15130d" },
  welcomeHero: { height: 190, overflow: "hidden", justifyContent: "flex-end", marginBottom: 22, borderRadius: 16, borderWidth: 1, borderColor: "#4b4228" },
  bookingHero: { height: 205, overflow: "hidden", justifyContent: "flex-end", marginBottom: 24, borderRadius: 16, borderWidth: 1, borderColor: "#4b4228" },
  heroImage: { borderRadius: 16 },
  heroShade: { flex: 1, justifyContent: "flex-end", padding: 18, backgroundColor: "rgba(5,5,5,0.52)" },
  heroEyebrow: { color: GOLD, fontSize: 9, fontWeight: "800", letterSpacing: 1.8, marginBottom: 7 },
  heroTitle: { color: "#fff", fontSize: 27, lineHeight: 31, fontWeight: "800", letterSpacing: -0.5 },
  heroCopy: { color: "#eee", fontSize: 12, marginTop: 7 },
  roleEyebrow: { color: GOLD, fontSize: 8, fontWeight: "700", letterSpacing: 1.3 },
  roleTitle: { color: "#fff", fontSize: 18, fontWeight: "700", marginTop: 10 },
  roleCopy: { color: "#aaa", fontSize: 11, lineHeight: 17, marginTop: 6 },
  switchRole: { alignSelf: "flex-start", paddingVertical: 6, marginBottom: 14 },
  switchRoleText: { color: "#a99a75", fontSize: 8, fontWeight: "700", letterSpacing: 0.8 },
  galleryGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12, marginTop: 4, marginBottom: 20 },
  galleryCard: { width: "48.5%", height: 192, overflow: "hidden", borderWidth: 1, borderColor: "#4b4228", borderRadius: 13, backgroundColor: "#111" },
  galleryImage: { flex: 1, justifyContent: "flex-end" },
  galleryImageInner: { borderRadius: 12 },
  galleryShade: { padding: 10, backgroundColor: "rgba(5,5,5,0.68)" },
  galleryName: { color: "#fff", fontSize: 13, fontWeight: "800" },
  galleryMeta: { color: "#ddd", fontSize: 9, marginTop: 4 },
  galleryCta: { color: GOLD, fontSize: 8, fontWeight: "800", letterSpacing: 0.5, marginTop: 8 },
  savedCard: { padding: 16, marginTop: 14, borderWidth: 1, borderColor: GOLD, borderRadius: 12, backgroundColor: "#15130d" },
  calendarDay: { padding: 12, marginTop: 9, borderWidth: 1, borderColor: "#333", borderRadius: 10, backgroundColor: "#111" },
  calendarDate: { color: GOLD, fontSize: 12, fontWeight: "700", marginBottom: 7, textTransform: "capitalize" },
  calendarEmpty: { color: "#888", fontSize: 11 },
  settingLabel: { color: "#ddd", fontSize: 12, marginBottom: 6, marginTop: 10 },
  clientActions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  smallAction: { borderWidth: 1, borderColor: "#555", borderRadius: 8, padding: 9 },
  smallActionText: { color: "#ddd", fontSize: 9, fontWeight: "700" },
  savedCode: { color: GOLD, fontSize: 25, fontWeight: "800", letterSpacing: 2, marginTop: 6, marginBottom: 12 },
  savedLine: { color: "#eee", fontSize: 12, marginBottom: 7 },
  savedStatus: { color: GOLD, fontSize: 9, fontWeight: "700", letterSpacing: 1, marginTop: 6 },
  adminSummary: { padding: 15, gap: 7, marginVertical: 18, borderWidth: 1, borderColor: "#4b4228", borderRadius: 11, backgroundColor: "#15130d" },
  adminSummaryLabel: { color: "#aaa08a", fontSize: 8, fontWeight: "700", letterSpacing: 1 },
  adminSummaryValue: { color: "#fff", fontSize: 14, fontWeight: "700", marginBottom: 8 },
  adminAction: { minHeight: 42, alignItems: "center", justifyContent: "center", marginTop: 12, paddingHorizontal: 8, borderRadius: 8, backgroundColor: GOLD },
  adminActionText: { color: "#080808", fontSize: 9, fontWeight: "800", textAlign: "center" },
  logo: { width: 40, height: 40, borderWidth: 1, borderColor: GOLD, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  logoT: { color: GOLD, fontSize: 23, fontWeight: "700" },
  brand: { color: "#fff", fontSize: 13, fontWeight: "800", letterSpacing: 3 },
  subbrand: { color: "#96928a", fontSize: 8, letterSpacing: 1.2, marginTop: 3 },
  demoPill: { borderWidth: 1, borderColor: GOLD, borderRadius: 20, paddingVertical: 6, paddingHorizontal: 10 },
  headerBack: { borderWidth: 1, borderColor: "#4a4a4a", borderRadius: 18, paddingVertical: 7, paddingHorizontal: 10, marginRight: 2 },
  headerBackText: { color: "#ddd", fontSize: 8, fontWeight: "700", letterSpacing: 0.5 },
  demoText: { color: GOLD, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  kicker: { color: GOLD, fontSize: 10, fontWeight: "700", letterSpacing: 2.3, marginBottom: 13 },
  title: { color: "#fff", fontSize: 43, lineHeight: 47, fontWeight: "700", letterSpacing: -1.5 },
  intro: { color: "#aaa", fontSize: 14, lineHeight: 21, marginTop: 12, marginBottom: 26 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 11, marginTop: 26, marginBottom: 12 },
  sectionNo: { color: GOLD, fontSize: 10, fontWeight: "700" },
  sectionTitle: { color: "#fff", fontSize: 18, fontWeight: "700" },
  service: { minHeight: 83, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 9, marginBottom: 8, borderWidth: 1, borderColor: "#323232", borderRadius: 12, backgroundColor: "#111" },
  serviceImage: { width: 58, height: 62 },
  serviceImageInner: { borderRadius: 8 },
  selected: { borderColor: GOLD, backgroundColor: "#17150e" },
  radio: { width: 19, height: 19, borderRadius: 10, borderWidth: 1, borderColor: "#666", alignItems: "center", justifyContent: "center" },
  radioOn: { borderColor: GOLD },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: GOLD },
  serviceName: { color: "#fff", fontSize: 14, fontWeight: "600" },
  serviceMeta: { color: "#999", fontSize: 11, marginTop: 4 },
  chevron: { color: GOLD, fontSize: 24 },
  helper: { color: "#999", fontSize: 12, lineHeight: 18, marginBottom: 12 },
  days: { gap: 8, paddingBottom: 4 },
  day: { width: 91, minHeight: 57, justifyContent: "center", padding: 9, borderWidth: 1, borderColor: "#333", borderRadius: 10, backgroundColor: "#111" },
  dayOn: { borderColor: GOLD, backgroundColor: "#1d190e" },
  dayFull: { opacity: 0.42 },
  dayText: { color: "#eee", fontSize: 11, fontWeight: "600", textTransform: "capitalize" },
  dayTextOn: { color: GOLD },
  dayStatus: { color: "#888", fontSize: 8, marginTop: 5, letterSpacing: 1 },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12, padding: 10, borderWidth: 1, borderColor: "#333", borderRadius: 10, backgroundColor: "#101010" },
  time: { width: "31%", height: 40, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#333", borderRadius: 9, backgroundColor: "#111" },
  timeOn: { borderColor: GOLD, backgroundColor: "#1d190e" },
  timeText: { color: "#eee", fontSize: 12, fontWeight: "600" },
  timeTextOn: { color: GOLD },
  input: { height: 48, paddingHorizontal: 13, marginBottom: 9, borderWidth: 1, borderColor: "#333", borderRadius: 9, color: "#fff", backgroundColor: "#111", fontSize: 13 },
  providerGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  provider: { width: "48%", minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 9, paddingHorizontal: 10, borderWidth: 1, borderColor: "#333", borderRadius: 9, backgroundColor: "#111" },
  providerLogoWrap: { width: 44, height: 38, alignItems: "center", justifyContent: "center", borderRadius: 6, backgroundColor: "#fff", padding: 3 },
  providerLogo: { width: "100%", height: "100%" },
  providerOn: { borderColor: GOLD, backgroundColor: "#1d190e" },
  providerText: { color: "#bbb", fontSize: 12, fontWeight: "600" },
  providerTextOn: { color: GOLD },
  notice: { padding: 13, marginTop: 14, borderLeftWidth: 2, borderLeftColor: GOLD, backgroundColor: "#17150e" },
  noticeText: { color: "#c6c0b3", fontSize: 11, lineHeight: 17 },
  button: { minHeight: 52, alignItems: "center", justifyContent: "center", marginTop: 16, paddingHorizontal: 12, borderRadius: 10, backgroundColor: GOLD },
  buttonText: { color: "#090909", fontSize: 11, fontWeight: "800", letterSpacing: 0.7, textAlign: "center" },
  secondaryButton: { minHeight: 44, alignItems: "center", justifyContent: "center", marginTop: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: "#555", borderRadius: 10 },
  secondaryButtonText: { color: "#ddd", fontSize: 10, fontWeight: "700", letterSpacing: 0.5, textAlign: "center" },
  foot: { color: "#777", fontSize: 10, textAlign: "center", marginTop: 20 },
  success: { alignItems: "center", paddingTop: 12 },
  confirmBanner: { width: "100%", padding: 18, marginBottom: 20, borderRadius: 15, borderWidth: 1, borderColor: "#4b4228", backgroundColor: "#17150e" },
  confirmEyebrow: { color: GOLD, fontSize: 9, fontWeight: "800", letterSpacing: 1.5 },
  confirmTitle: { color: "#fff", fontSize: 26, fontWeight: "800", marginTop: 9 },
  confirmCopy: { color: "#bbb", fontSize: 12, marginTop: 5 },
  calendarButton: { width: "100%", minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 15, borderWidth: 1, borderColor: GOLD, borderRadius: 10, backgroundColor: "#17150e" },
  calendarButtonText: { color: GOLD, fontSize: 11, fontWeight: "800", letterSpacing: 0.7 },
  check: { color: GOLD, fontSize: 45, marginVertical: 15 },
  successTitle: { color: "#fff", fontSize: 27, fontWeight: "700", textAlign: "center" },
  successCopy: { color: "#aaa", fontSize: 13, marginTop: 9, textAlign: "center" },
  codeBox: { width: "100%", alignItems: "center", padding: 22, marginTop: 25, borderWidth: 1, borderColor: GOLD, borderRadius: 13, backgroundColor: "#17150e" },
  codeLabel: { color: "#b9ad8d", fontSize: 9, letterSpacing: 1.6 },
  code: { color: GOLD, fontSize: 32, fontWeight: "800", letterSpacing: 3, marginTop: 8 },
  receipt: { width: "100%", gap: 11, padding: 16, marginTop: 16, borderRadius: 10, backgroundColor: "#151515" },
  receiptLine: { color: "#ddd", fontSize: 12 },
});