// Loads Razorpay Checkout once. The key ID is public; the secret never reaches the browser.
let loading = null;
export function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { loading = null; reject(new Error('Could not load the payment window')); };
      document.body.appendChild(s);
    });
  }
  return loading;
}
