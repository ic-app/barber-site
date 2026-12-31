import React, { useMemo, useState } from "react";
import { SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, Pressable, View, TextInput, Alert } from "react-native";

const GOLD = "#d7b45a";
const DAILY_CAPACITY = 20;
const services = [
  { id: "coupe", name: "Coupe signature", duration: "30 min" },
  { id: "barbe", name: "Taille de barbe", duration: "20 min" },
  { id: "duo", name: "Coupe & barbe", duration: "50 min" },
  { id: "beaute", name: "Soin beauté", duration: "45 min" }
];
const providers = ["M-Pesa", "Orange Money", "Airtel Money", "Afrimoney"];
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
  const [showTimeOptions, setShowTimeOptions] = useState(false);
  const dayTimes = useMemo(() => {
    const selected = days[day];
    if (!selected || selected.closed || activeCounts[day] >= DAILY_CAPACITY) return [];
    const [endHour, endMinute] = lastBookingTime(selected.date).split(":").map(Number);
    const end = endHour * 60 + endMinute;
    const isToday = selected.date.toDateString() === new Date().toDateString();
    const now = new Date().toTimeString().slice(0, 5);
    const available = [];
    for (let minute = 7 * 60 + 30; minute <= end; minute += 30) {
      const option = String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");
      const key = selected.date.toDateString() + "|" + option;
      if ((isToday && option <= now) || reservedSlots.includes(key)) continue;
      available.push(option);
    }
    return available;
  }, [days, day, activeCounts, reservedSlots]);
  const [provider, setProvider] = useState("M-Pesa");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [rescheduled, setRescheduled] = useState(false);
  const [code, setCode] = useState("");
  function confirmDemo() {
    if (!name.trim() || phone.trim().length < 9 || !time) {
      Alert.alert("Il manque une information", "Ajoute ton nom, ton numéro et choisis une heure.");
      return;
    }
    const selectedDay = days[day];
    if (selectedDay.closed || !dayTimes.includes(time)) {
      Alert.alert("Heure non disponible", "Ce créneau n’est plus disponible. Choisis une heure proposée.");
      setTime("");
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
    setCode("TOV-" + Math.floor(100000 + Math.random() * 900000));
    setConfirmed(true);
  }
  function reset() {
    setConfirmed(false);
    setRescheduled(false);
    setTime("");
    setCode("");
  }
  function reportNextWeek() {
    const nextDate = new Date(days[day].date);
    nextDate.setDate(nextDate.getDate() + 7);
    const nextIndex = days.findIndex(d => d.date.toDateString() === nextDate.toDateString());
    const currentKey = days[day].date.toDateString() + "|" + time;
    const nextKey = nextIndex >= 0 ? days[nextIndex].date.toDateString() + "|" + time : "";
    if (nextIndex < 0 || days[nextIndex].closed || activeCounts[nextIndex] >= DAILY_CAPACITY || reservedSlots.includes(nextKey)) {
      setActiveCounts(counts => counts.map((count, idx) => idx === day ? Math.max(0, count - 1) : count));
      setReservedSlots(slots => slots.filter(slot => slot !== currentKey));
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
    Alert.alert("Rendez-vous reporté", "Même jour et même heure la semaine prochaine. L’ancien créneau est libéré.");
  }
  function finishAppointment() {
    const completedKey = days[day].date.toDateString() + "|" + time;
    setActiveCounts(counts => counts.map((count, idx) => idx === day ? Math.max(0, count - 1) : count));
    setReservedSlots(slots => slots.filter(slot => slot !== completedKey));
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
          <View style={s.demoPill}><Text style={s.demoText}>DÉMO</Text></View>
        </View>

        {confirmed ? (
          <View style={s.success}>
            <Text style={s.kicker}>RENDEZ-VOUS CONFIRMÉ</Text>
            <Text style={s.check}>✓</Text>
            <Text style={s.successTitle}>C’est réservé, {name.split(" ")[0]}.</Text>
            <Text style={s.successCopy}>{rescheduled ? "Rendez-vous reporté au même jour et à la même heure la semaine prochaine." : "Voici ton code à présenter au salon."}</Text>
            <View style={s.codeBox}><Text style={s.codeLabel}>CODE DE VALIDATION</Text><Text style={s.code}>{code}</Text></View>
            <View style={s.receipt}>
              <Text style={s.receiptLine}>{services.find(x => x.id === service)?.name}</Text>
              <Text style={s.receiptLine}>{dayLabel(days[day].date)} · {time}</Text>
              <Text style={s.receiptLine}>{provider} · paiement simulé</Text>
            </View>
            <View style={s.notice}><Text style={s.noticeText}>Aucun paiement réel n’a été effectué. La notification de Tovery et le SMS sont simulés dans cette démo.</Text></View>
            <Pressable style={s.button} onPress={rescheduled ? finishAppointment : reportNextWeek}><Text style={s.buttonText}>{rescheduled ? "SIMULER LA FIN DU RENDEZ-VOUS" : "SIMULER L’ABSENCE ET REPORTER"}</Text></Pressable>
            <Text style={s.helper}>{rescheduled ? "Tovery marque le service terminé pour libérer cette place." : "Après l’heure du rendez-vous, le créneau est reporté la semaine suivante à la même heure. La place actuelle est libérée."}</Text>
            <Pressable style={s.secondaryButton} onPress={reset}><Text style={s.secondaryButtonText}>TESTER UNE AUTRE RÉSERVATION</Text></Pressable>
          </View>
        ) : (
          <>
            <Text style={s.kicker}>RÉSERVATION EN LIGNE</Text>
            <Text style={s.title}>Votre moment.{ "\n" }Votre style.</Text>
            <Text style={s.intro}>Choisis ton service et un créneau chez Tovery, à Limete Résidentiel.</Text>

            <View style={s.sectionHead}><Text style={s.sectionNo}>01</Text><Text style={s.sectionTitle}>Choisir un service</Text></View>
            {services.map(item => (
              <Pressable key={item.id} onPress={() => setService(item.id)} style={[s.service, service === item.id && s.selected]}>
                <View style={[s.radio, service === item.id && s.radioOn]}>{service === item.id && <View style={s.radioDot} />}</View>
                <View style={{ flex: 1 }}><Text style={s.serviceName}>{item.name}</Text><Text style={s.serviceMeta}>{item.duration} · tarif à confirmer</Text></View>
                
              </Pressable>
            ))}

            <View style={s.sectionHead}><Text style={s.sectionNo}>02</Text><Text style={s.sectionTitle}>Date et heure</Text></View>
            <Text style={s.helper}>{activeCounts[day]}/20 places prises. Réservation possible jusqu’à {lastBookingTime(days[day].date)}. Le dimanche, le salon est fermé.</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.days}>
              {days.map((d, idx) => (
                <Pressable disabled={d.closed || activeCounts[idx] >= DAILY_CAPACITY} key={idx} onPress={() => { setDay(idx); setTime(""); setShowTimeOptions(false); }} style={[s.day, day === idx && s.dayOn, (d.closed || activeCounts[idx] >= DAILY_CAPACITY) && s.dayFull]}>
                  <Text style={[s.dayText, day === idx && s.dayTextOn]}>{dayLabel(d.date)}</Text>
                  <Text style={[s.dayStatus, day === idx && s.dayTextOn]}>{d.closed ? "FERMÉ" : activeCounts[idx] >= DAILY_CAPACITY ? "COMPLET" : idx === 0 ? `${activeCounts[idx]}/20` : "OUVERT"}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={s.helper}>Heures disponibles jusqu’à {lastBookingTime(days[day].date)}. Les heures déjà réservées sont retirées.</Text>
            <Pressable accessibilityRole="button" onPress={() => setShowTimeOptions(open => !open)} style={s.timePicker}>
              <Text style={time ? s.timePickerValue : s.timePickerPlaceholder}>{time || "Choisir une heure"}</Text>
              <Text style={s.timePickerAction}>{showTimeOptions ? "MASQUER" : "VOIR LES HEURES"}</Text>
            </Pressable>
            {showTimeOptions && <View style={s.timeGrid}>
              {dayTimes.map(t => <Pressable key={t} onPress={() => { setTime(t); setShowTimeOptions(false); }} style={[s.time, time === t && s.timeOn]}><Text style={[s.timeText, time === t && s.timeTextOn]}>{t}</Text></Pressable>)}
              {dayTimes.length === 0 && <Text style={s.helper}>Aucune heure disponible pour cette journée. Choisis une autre date.</Text>}
            </View>}

            <View style={s.sectionHead}><Text style={s.sectionNo}>03</Text><Text style={s.sectionTitle}>Tes coordonnées</Text></View>
            <TextInput value={name} onChangeText={setName} placeholder="Nom complet" placeholderTextColor="#777" style={s.input} />
            <TextInput value={phone} onChangeText={setPhone} placeholder="Téléphone (+243…)" placeholderTextColor="#777" keyboardType="phone-pad" style={s.input} />

            <View style={s.sectionHead}><Text style={s.sectionNo}>04</Text><Text style={s.sectionTitle}>Moyen de paiement</Text></View>
            <Text style={s.helper}>Choisis un opérateur pour voir le parcours de paiement simulé.</Text>
            <View style={s.providerGrid}>
              {providers.map(p => <Pressable key={p} onPress={() => setProvider(p)} style={[s.provider, provider === p && s.providerOn]}><Text style={[s.providerText, provider === p && s.providerTextOn]}>{p}</Text></Pressable>)}
            </View>
            <View style={s.notice}><Text style={s.noticeText}>DÉMO — Aucun débit réel. Le tarif sera ajouté après validation des prix du salon.</Text></View>
            <Pressable style={s.button} onPress={confirmDemo}><Text style={s.buttonText}>SIMULER LE PAIEMENT ET RÉSERVER</Text></Pressable>
            <Text style={s.foot}>Tovery · 12e Rue, n° 672A · Limete Résidentiel</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#090909" },
  page: { paddingHorizontal: 22, paddingBottom: 42 },
  top: { height: 68, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderBottomColor: "#292929", marginBottom: 30 },
  logo: { width: 40, height: 40, borderWidth: 1, borderColor: GOLD, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  logoT: { color: GOLD, fontSize: 23, fontWeight: "700" },
  brand: { color: "#fff", fontSize: 13, fontWeight: "800", letterSpacing: 3 },
  subbrand: { color: "#96928a", fontSize: 8, letterSpacing: 1.2, marginTop: 3 },
  demoPill: { borderWidth: 1, borderColor: GOLD, borderRadius: 20, paddingVertical: 6, paddingHorizontal: 10 },
  demoText: { color: GOLD, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  kicker: { color: GOLD, fontSize: 10, fontWeight: "700", letterSpacing: 2.3, marginBottom: 13 },
  title: { color: "#fff", fontSize: 43, lineHeight: 47, fontWeight: "700", letterSpacing: -1.5 },
  intro: { color: "#aaa", fontSize: 14, lineHeight: 21, marginTop: 12, marginBottom: 26 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 11, marginTop: 26, marginBottom: 12 },
  sectionNo: { color: GOLD, fontSize: 10, fontWeight: "700" },
  sectionTitle: { color: "#fff", fontSize: 18, fontWeight: "700" },
  service: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 13, marginBottom: 8, borderWidth: 1, borderColor: "#323232", borderRadius: 12, backgroundColor: "#111" },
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
  timePicker: { height: 48, paddingHorizontal: 13, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: "#555", borderRadius: 9, backgroundColor: "#111" },
  timePickerValue: { color: "#fff", fontSize: 13, fontWeight: "600" },
  timePickerPlaceholder: { color: "#888", fontSize: 13 },
  timePickerAction: { color: GOLD, fontSize: 9, fontWeight: "700", letterSpacing: 0.5 },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12, padding: 10, borderWidth: 1, borderColor: "#333", borderRadius: 10, backgroundColor: "#101010" },
  time: { width: "31%", height: 40, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#333", borderRadius: 9, backgroundColor: "#111" },
  timeOn: { borderColor: GOLD, backgroundColor: "#1d190e" },
  timeText: { color: "#eee", fontSize: 12, fontWeight: "600" },
  timeTextOn: { color: GOLD },
  input: { height: 48, paddingHorizontal: 13, marginBottom: 9, borderWidth: 1, borderColor: "#333", borderRadius: 9, color: "#fff", backgroundColor: "#111", fontSize: 13 },
  providerGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  provider: { width: "48%", height: 43, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#333", borderRadius: 9, backgroundColor: "#111" },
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
  success: { alignItems: "center", paddingTop: 28 },
  check: { color: GOLD, fontSize: 45, marginVertical: 15 },
  successTitle: { color: "#fff", fontSize: 27, fontWeight: "700", textAlign: "center" },
  successCopy: { color: "#aaa", fontSize: 13, marginTop: 9, textAlign: "center" },
  codeBox: { width: "100%", alignItems: "center", padding: 22, marginTop: 25, borderWidth: 1, borderColor: GOLD, borderRadius: 13, backgroundColor: "#17150e" },
  codeLabel: { color: "#b9ad8d", fontSize: 9, letterSpacing: 1.6 },
  code: { color: GOLD, fontSize: 32, fontWeight: "800", letterSpacing: 3, marginTop: 8 },
  receipt: { width: "100%", gap: 11, padding: 16, marginTop: 16, borderRadius: 10, backgroundColor: "#151515" },
  receiptLine: { color: "#ddd", fontSize: 12 },
});