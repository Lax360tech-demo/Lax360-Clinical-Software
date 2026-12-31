import math


def round2(value) -> float:
    try:
        num = float(value or 0)
        if not math.isfinite(num):
            return 0.0
        return round(num + 1e-12, 2)
    except (TypeError, ValueError):
        return 0.0


def calculate_invoice_breakdown(inv: dict) -> dict:
    items = inv.get("items") if isinstance(inv.get("items"), list) else []
    supply_type = "inter" if inv.get("supplyType") == "inter" else "intra"
    pricing_mode = "inclusive" if inv.get("pricingMode") == "inclusive" else "exclusive"
    default_tax_rate = max(0.0, float(inv.get("taxRate") or 0))
    discount_total = max(0.0, float(inv.get("discount") or 0))

    raw_lines = []
    for item in items:
        qty = max(0.0, float(item.get("qty", 1) if item.get("qty") is not None else 1))
        unit_price = max(0.0, float(item.get("unitPrice", 0) or 0))
        raw_amount = round2(qty * unit_price)
        is_exempt = bool(item.get("isExempt"))
        rate_val = item.get("gstRate")
        rate = 0.0 if is_exempt else max(0.0, float(rate_val if rate_val is not None else default_tax_rate))
        raw_lines.append({**item, "qty": qty, "unitPrice": unit_price, "rawAmount": raw_amount, "isExempt": is_exempt, "gstRate": rate})

    gross_subtotal = round2(sum(l["rawAmount"] for l in raw_lines))
    effective_discount = round2(min(gross_subtotal, discount_total))

    taxable_amount = 0.0
    exempt_amount = 0.0
    total_gst = 0.0
    cgst = 0.0
    sgst = 0.0
    igst = 0.0
    remaining_discount = effective_discount

    for idx, line in enumerate(raw_lines):
        is_last = idx == len(raw_lines) - 1
        if gross_subtotal > 0:
            line_discount = round2(max(0.0, remaining_discount)) if is_last else round2((line["rawAmount"] / gross_subtotal) * effective_discount)
        else:
            line_discount = 0.0
        remaining_discount = round2(remaining_discount - line_discount)

        net_line = round2(max(0.0, line["rawAmount"] - line_discount))
        line_taxable = net_line
        line_gst = 0.0

        if not line["isExempt"] and line["gstRate"] > 0:
            if pricing_mode == "inclusive":
                line_taxable = round2(net_line / (1.0 + line["gstRate"] / 100.0))
                line_gst = round2(net_line - line_taxable)
            else:
                line_taxable = net_line
                line_gst = round2(line_taxable * (line["gstRate"] / 100.0))
            taxable_amount = round2(taxable_amount + line_taxable)
        else:
            exempt_amount = round2(exempt_amount + net_line)

        line_cgst = line_sgst = line_igst = 0.0
        if line_gst > 0:
            if supply_type == "inter":
                line_igst = line_gst
            else:
                line_cgst = round2(line_gst / 2.0)
                line_sgst = round2(line_gst - line_cgst)

        total_gst = round2(total_gst + line_gst)
        cgst = round2(cgst + line_cgst)
        sgst = round2(sgst + line_sgst)
        igst = round2(igst + line_igst)

    grand_total = (
        round2(max(0.0, gross_subtotal - effective_discount))
        if pricing_mode == "inclusive"
        else round2(taxable_amount + exempt_amount + total_gst)
    )

    payments = inv.get("payments") if isinstance(inv.get("payments"), list) else []
    successful_paid = 0.0
    total_refunded = 0.0
    if payments:
        for p in payments:
            p_status = str(p.get("status") or "Success").lower()
            amt = max(0.0, float(p.get("amount") or 0))
            if p_status == "failed":
                continue
            if p.get("type") == "refund":
                total_refunded = round2(total_refunded + amt)
            else:
                successful_paid = round2(successful_paid + amt)
    else:
        successful_paid = round2(max(0.0, float(inv.get("paidAmount") or 0)))

    net_paid = round2(max(0.0, successful_paid - total_refunded))
    return {
        "subtotal": gross_subtotal,
        "discount": effective_discount,
        "taxableAmount": taxable_amount,
        "exemptAmount": exempt_amount,
        "cgst": cgst,
        "sgst": sgst,
        "igst": igst,
        "totalGst": total_gst,
        "grandTotal": grand_total,
        "netPaid": net_paid,
    }
