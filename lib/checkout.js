import { supabase } from "./supabaseClient"

export const DHAKA_CITY = "DHAKA_CITY"
export const PROFILE_KEY = "lf_customer"

export const DEFAULT_SETTINGS = {
  delivery_charge_dhaka: 50,
  delivery_charge_outside: 60,
  free_delivery_threshold: 1000,
  pickup_available: true,
  pickup_address: "Mirpur 12, Dhaka",
  pickup_charge: 0,
  whatsapp_number: "8801877270165",
  payment_logos: [],
  payment_methods: []
}

function num(v, fallback) {
  const n = Number(v)
  return Number.isNaN(n) ? fallback : n
}

export async function fetchDeliverySettings() {
  const { data, error } = await supabase
    .from("settings")
    .select("key,value")
    .in("key", [
      "delivery_charge_dhaka", "delivery_charge_outside",
      "free_delivery_threshold", "pickup_available",
      "pickup_address", "pickup_charge", "whatsapp_number", "payment_logos", "payment_methods"
    ])
  if (error || !data || !data.length) return DEFAULT_SETTINGS
  const map = {}
  data.forEach(r => { map[r.key] = r.value })
  let logos = []
  try { logos = JSON.parse(map.payment_logos || "[]") } catch (e) { logos = [] }
  let methods = []
  try { methods = JSON.parse(map.payment_methods || "[]") } catch (e) { methods = [] }
  if (!Array.isArray(methods) || !methods.length) {
    methods = (Array.isArray(logos) ? logos : []).map(u => ({ name: "", logo: u }))
  }
  methods = methods
    .map(m => ({ name: String((m && m.name) || "").trim(), logo: String((m && (m.logo || m.url)) || "").trim() }))
    .filter(m => m.name || m.logo)
  return {
    delivery_charge_dhaka: num(map.delivery_charge_dhaka, 50),
    delivery_charge_outside: num(map.delivery_charge_outside, 60),
    free_delivery_threshold: num(map.free_delivery_threshold, 1000),
    pickup_available: map.pickup_available === "true",
    pickup_address: map.pickup_address || "Mirpur 12, Dhaka",
    pickup_charge: num(map.pickup_charge, 0),
    whatsapp_number: map.whatsapp_number || "8801877270165",
    payment_logos: Array.isArray(logos) ? logos : [],
    payment_methods: methods
  }
}

// Same rules as the original site (including its exact "Dhaka" match).
export function deliveryFor(settings, subtotal, method, city) {
  if (method === "pickup") {
    return { charge: settings.pickup_charge, label: "Store Pickup", isFree: true }
  }
  const cityForPricing = city === DHAKA_CITY ? "Dhaka" : city
  const isDhaka = (cityForPricing || "").trim().toLowerCase() === "dhaka"
  let charge = isDhaka ? settings.delivery_charge_dhaka : settings.delivery_charge_outside
  const isFree = subtotal >= settings.free_delivery_threshold
  if (isFree) charge = 0
  return {
    charge,
    label: isFree ? "Free Delivery" : (isDhaka ? "Dhaka Delivery" : "Outside Dhaka Delivery"),
    isFree
  }
}

export function couponDiscount(coupon, subtotal) {
  if (!coupon) return 0
  const raw = coupon.type === "percent"
    ? subtotal * Number(coupon.value) / 100
    : Number(coupon.value)
  return Math.min(raw, subtotal)
}

export function getProfile() {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY)) } catch (e) { return null }
}

export function setProfile(p) {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)) } catch (e) {}
}

// Orders this device placed or looked up: [{ ref, phone }], newest first.
// Only order number + phone together can read an order (track_order), so the
// list lives on the device instead of being searchable by phone alone.
export const ORDERS_KEY = "lf_orders"

export function getSavedOrders() {
  try {
    const v = JSON.parse(localStorage.getItem(ORDERS_KEY))
    return Array.isArray(v) ? v.filter(o => o && o.ref && o.phone) : []
  } catch (e) { return [] }
}

export function saveOrder(ref, phone) {
  try {
    const list = getSavedOrders().filter(o => o.ref !== ref)
    list.unshift({ ref, phone })
    localStorage.setItem(ORDERS_KEY, JSON.stringify(list.slice(0, 20)))
  } catch (e) {}
}

export function clearSavedOrders() {
  try { localStorage.removeItem(ORDERS_KEY) } catch (e) {}
}
