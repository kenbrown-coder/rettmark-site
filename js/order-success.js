(function () {
  try {
    var raw = sessionStorage.getItem("rettmark_last_order");
    if (!raw) return;
    sessionStorage.removeItem("rettmark_last_order");
    var o = JSON.parse(raw);
    var el = document.getElementById("order-success-detail");
    if (el && o.transactionId) {
      var parts = [];
      if (o.invoiceNumber) {
        parts.push("Order # " + o.invoiceNumber);
      }
      parts.push("Transaction ID: " + o.transactionId);
      if (o.authCode) {
        parts.push("Auth code: " + o.authCode);
      }
      el.textContent = parts.join(" · ");
    }
  } catch (e) {}
})();
