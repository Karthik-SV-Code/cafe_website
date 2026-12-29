window.CC_CONFIG = {
  brandName: 'Cafe Corner',
  tagline: '100% Pure Vegetarian • Artisan Cafe & Kitchen',
  address: 'Main Road, Kalady, Kerala 683574',
  phone: '+91 98470 12345',
  mapUrl: 'https://maps.google.com/?q=Kalady,+Kerala+683574',
  gstin: '32AAACC1234F1Z5',
  upiId: 'cafecorner@upi',
  feedbackUrl: 'feedback.html',
  publicBaseUrl: 'https://cafecorner.example',
  staffPin: '2027',
  fssai: '11324001000999',
  cashierDefault: 'POS-01 (Karthik)',
  wifi: {
    ssid: 'CafeCorner_Guest_5G',
    password: 'CafeCorner#2027',
    note: 'High-speed complimentary Wi-Fi for all dining guests.'
  },
  openingHour: 8,
  closingHour: 22,
  footerNote: 'Thank you for dining at Cafe Corner! Goods once served are non-refundable. Visit again.',
  schemaVersion: 2,
  storageKey: 'cafe_corner_enterprise_v2',
  channelName: 'cafe_corner_enterprise_sync',
  currency: 'INR',
  locale: 'en-IN',
  defaultGstPct: 5,
  interstateMode: false,
  packagingFeePaise: 2000,
  deliveryFeePaise: 4000,
  serviceChargePct: 0,
  loyaltyEarnPer100: 5,
  loyaltyValuePaise: 100,
  coupons: {
    FIRST10:   { type: 'percent', value: 10, maxDiscountPaise: 15000, minOrderPaise: 0,     label: '10% off up to ₹150' },
    CAFE50:    { type: 'flat',    value: 5000, maxDiscountPaise: 5000, minOrderPaise: 39900, label: 'Flat ₹50 off above ₹399' },
    STUDENT15: { type: 'percent', value: 15, maxDiscountPaise: 20000, minOrderPaise: 25000, label: '15% off above ₹250' },
    COMBO100:  { type: 'flat',    value: 10000, maxDiscountPaise: 10000, minOrderPaise: 79900, label: 'Flat ₹100 off above ₹799' }
  },
  isOpenNow() {
    const h = new Date().getHours();
    return h >= this.openingHour && h < this.closingHour;
  },
  hoursLabel() {
    const open = this.isOpenNow();
    const fmt = (hr) => (hr === 12 ? '12:00 PM' : hr > 12 ? (hr - 12) + ':00 PM' : hr + ':00 AM');
    return open ? `Open now • Closes at ${fmt(this.closingHour)}` : `Closed • Opens at ${fmt(this.openingHour)}`;
  }
};
