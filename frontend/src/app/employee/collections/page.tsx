"use client";

import React, { Suspense, useMemo, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileText,
  MessageCircle,
  Plus,
  Printer,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { jsPDF } from "jspdf";
import { DashboardShell, BottomNavItem } from "@/components/DashboardShell";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";

const employeeBottomNav: BottomNavItem[] = [
  { label: "Home", href: "/employee", icon: "🏠" },
  { label: "Customers", href: "/employee/customers", icon: "👥" },
  { label: "Loans", href: "/employee/loans", icon: "💵" },
  { label: "Collect", href: "/employee/collections", icon: "💰" },
];

type CollectTab =
  | "New Collection"
  | "Today's Collections"
  | "Collection History"
  | "Payment Receipts";

const TABS: CollectTab[] = [
  "New Collection",
  "Today's Collections",
  "Collection History",
  "Payment Receipts",
];

interface LoanOption {
  _id: string;
  id: string;
  docNo: string;
  customerName: string;
  customerId: string;
  customerPhone: string;
  loanAmount: number;
  principalAmount: number;
  paidInstallments: number;
  totalInstallments: number;
  forwardBalance: number;
  capitalPerDay: number;
  interestPerDay: number;
  diPerDay: number;
  isFirstPayment: boolean;
  documentChargePercent: number;
  gracePeriodDays?: number;
  lateInterestEnabled?: boolean;
  lateInterestRate?: number;
  lateInterestCalculationType?: string;
  lateInterestCalculationBase?: string;
  schedule?: any[];
}

// Generate upcoming dates dynamically (next 10 days from today)
const generateUpcomingDates = () => {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < 10; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    dates.push(date.toISOString().split('T')[0]);
  }
  return dates;
};

const UPCOMING_DATES = generateUpcomingDates();

// Check if current time is within allowed collection window (7:00 AM - 7:00 PM Sri Lanka Time)
const isWithinCollectionWindow = (): boolean => {
  const now = new Date();
  const slTime = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Colombo",
    hour: "numeric",
    hour12: false,
  }).format(now);
  const hour = Number(slTime);
  return hour >= 7 && hour < 19;
};

function EmployeeCollectPaymentContent() {
  const searchParams = useSearchParams();
  const urlLoanId = searchParams.get("loanId");

  const [activeTab, setActiveTab] = useState<CollectTab>("New Collection");
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loans, setLoans] = useState<LoanOption[]>([]);
  const [loansLoading, setLoansLoading] = useState(false);
  const [selectedLoanId, setSelectedLoanId] = useState("");
  const [payDate, setPayDate] = useState("");
  const [showMoreDates, setShowMoreDates] = useState(false);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setPayDate(today);
    setSelectedDates([today]);
  }, []);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [todaysCollections, setTodaysCollections] = useState<any[]>([]);
  const [collectionsLoading, setCollectionsLoading] = useState(false);
  const [collectionHistory, setCollectionHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [savedReceipt, setSavedReceipt] = useState<{
    receiptNo: string;
    customerName: string;
    customerId: string;
    customerPhone: string;
    docNo: string;
    payDate: string;
    capitalPaid: number;
    interestPaid: number;
    diPaid: number;
    todayPaid: number;
    docCharge: number;
    loanAmount: number;
    installmentsLabel: string;
    forwardBalance: number;
    collectedBy: string;
    totalArrearsBefore?: number;
    remainingArrears?: number;
    isPartialArrears?: boolean;
  } | null>(null);
  const [printFormat, setPrintFormat] = useState<"thermal" | "a4">("thermal");
  const [customPayAmount, setCustomPayAmount] = useState<string>("");
  const [allowedTimeWindow, setAllowedTimeWindow] = useState(isWithinCollectionWindow());

  const selectedLoan = useMemo(
    () => loans.find((l) => l._id === selectedLoanId) || loans[0],
    [selectedLoanId, loans]
  );

  const filteredLoans = useMemo(() => {
    if (!searchQuery) return loans;
    const query = searchQuery.toLowerCase();
    return loans.filter(
      (l) =>
        l.customerId.toLowerCase().includes(query) ||
        l.id.toLowerCase().includes(query) ||
        l.customerName.toLowerCase().includes(query)
    );
  }, [searchQuery, loans]);

  useEffect(() => {
    // Get current user from localStorage/sessionStorage
    const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        setCurrentUser(user);
      } catch (e) {
        console.error("Error parsing user data:", e);
      }
    }
  }, []);

  // Update time window status every minute
  useEffect(() => {
    setAllowedTimeWindow(isWithinCollectionWindow());
    const interval = setInterval(() => {
      setAllowedTimeWindow(isWithinCollectionWindow());
    }, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchLoans = async () => {
      setLoansLoading(true);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
        const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
        const user = userStr ? JSON.parse(userStr) : null;
        const employeeId = user?.id || user?._id;

        if (!employeeId) {
          console.error("No employee ID found");
          return;
        }

        const response = await fetch(`${apiUrl}/loans?assignedEmployeeId=${employeeId}&status=active`);
        const data = await response.json();

        if (response.ok) {
          const apiLoans = data.loans || [];

          // Fetch schedule for each loan
          const loansWithSchedule = await Promise.all(apiLoans.map(async (l: any) => {
            try {
              const scheduleRes = await fetch(`${apiUrl}/loans/${l._id}/schedule`);
              if (scheduleRes.ok) {
                const scheduleData = await scheduleRes.json();
                return {
                  ...l,
                  schedule: scheduleData.schedule || []
                };
              }
              return { ...l, schedule: [] };
            } catch {
              return { ...l, schedule: [] };
            }
          }));

          // Transform API data to LoanOption format
          const transformedLoans: LoanOption[] = loansWithSchedule.map((l: any) => {
            const dailyInstallment = l.dailyInstallment || 0;
            const paidSchedules = (l.schedule || []).filter((s: any) => s.status === "paid" || s.status === "partial");
            const paidCount = paidSchedules.length;

            // Calculate capital/interest based on loan settings
            // Interest per day = principalAmount * (dailyInterestRate / 100)
            // Capital per day = dailyInstallment - interest per day
            const principalAmount = l.principalAmount || l.approvedAmount || 0;
            const dailyInterestRate = l.dailyInterestRate || 0;
            const interestPerDay = Math.round((principalAmount * (dailyInterestRate / 100)) * 100) / 100;
            const capitalPerDay = Math.max(0, Math.round((dailyInstallment - interestPerDay) * 100) / 100);

            return {
              _id: l._id,
              id: l.loanId,
              docNo: l.loanId.replace("LN-", ""),
              customerName: l.customerId?.fullName || "Unknown",
              customerId: l.customerId?.customerId || "Unknown",
              customerPhone: l.customerId?.phone || "Unknown",
              loanAmount: principalAmount,
              principalAmount,
              paidInstallments: paidCount,
              totalInstallments: l.durationDays || 60,
              forwardBalance: l.remainingBalance || 0,
              capitalPerDay,
              interestPerDay,
              diPerDay: 0,
              isFirstPayment: !l.documentChargePaid,
              documentChargePercent: l.documentChargePercent || 0,
              gracePeriodDays: l.gracePeriodDays,
              lateInterestEnabled: l.lateInterestEnabled,
              lateInterestRate: l.lateInterestRate,
              lateInterestCalculationType: l.lateInterestCalculationType,
              lateInterestCalculationBase: l.lateInterestCalculationBase,
              schedule: l.schedule || [],
            };
          });

          setLoans(transformedLoans);

          // Preselect loan if URL parameter exists
          if (urlLoanId) {
            const matchingLoan = transformedLoans.find((l) => l._id === urlLoanId || l.id === urlLoanId);
            if (matchingLoan) {
              setSelectedLoanId(matchingLoan._id);
            } else if (transformedLoans.length > 0) {
              setSelectedLoanId(transformedLoans[0]._id);
            }
          } else if (transformedLoans.length > 0 && !selectedLoanId) {
            setSelectedLoanId(transformedLoans[0]._id);
          }
        } else {
          console.error("Failed to fetch loans:", data.error);
          toast.error("Failed to load loans");
        }
      } catch (error) {
        console.error("Error fetching loans:", error);
        toast.error("Failed to load loans");
      } finally {
        setLoansLoading(false);
      }
    };

    fetchLoans();
  }, [savedReceipt, urlLoanId]);

  useEffect(() => {
    if (activeTab !== "Today's Collections") return;

    const fetchCollections = async () => {
      setCollectionsLoading(true);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
        const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
        const user = userStr ? JSON.parse(userStr) : null;
        const employeeId = user?.id || user?._id;

        if (!employeeId) {
          console.error("No employee ID found");
          return;
        }

        const response = await fetch(`${apiUrl}/collections?employeeId=${employeeId}`);
        const data = await response.json();

        if (response.ok) {
          setTodaysCollections(data.collections || []);
        } else {
          console.error("Failed to fetch collections:", data.error);
          toast.error("Failed to load today's collections");
        }
      } catch (error) {
        console.error("Error fetching collections:", error);
        toast.error("Failed to load today's collections");
      } finally {
        setCollectionsLoading(false);
      }
    };

    fetchCollections();
  }, [activeTab, savedReceipt]);

  useEffect(() => {
    if (activeTab !== "Collection History" && activeTab !== "Payment Receipts") return;

    const fetchHistory = async () => {
      setHistoryLoading(true);
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
        const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
        const user = userStr ? JSON.parse(userStr) : null;
        const employeeId = user?.id || user?._id;

        if (!employeeId) {
          console.error("No employee ID found");
          return;
        }

        const response = await fetch(`${apiUrl}/collections?employeeId=${employeeId}`);
        const data = await response.json();

        if (response.ok) {
          setCollectionHistory(data.collections || []);
        } else {
          console.error("Failed to fetch collection history:", data.error);
          toast.error("Failed to load collection history");
        }
      } catch (error) {
        console.error("Error fetching collection history:", error);
        toast.error("Failed to load collection history");
      } finally {
        setHistoryLoading(false);
      }
    };

    fetchHistory();
  }, [activeTab, savedReceipt]);

  const todayCollectionsList = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return loans.map((loan) => {
      const paidToday = todaysCollections.find(
        (c: any) => c.loanId?._id === loan._id &&
        c.collectedAt && new Date(c.collectedAt).toISOString().split('T')[0] === today
      );

      return {
        ...loan,
        isPaid: !!paidToday,
        payment: paidToday || null,
        dailyPayment: loan.capitalPerDay + loan.interestPerDay + loan.diPerDay,
      };
    });
  }, [todaysCollections, loans]);

  const loanDates = useMemo(() => {
    if (!selectedLoan) return UPCOMING_DATES;

    if (Array.isArray(selectedLoan.schedule) && selectedLoan.schedule.length > 0) {
      const unpaidDates = selectedLoan.schedule
        .filter((s: any) => s.status !== "paid" && s.dueDate)
        .map((s: any) => new Date(s.dueDate).toISOString().split("T")[0]);
      if (unpaidDates.length > 0) return unpaidDates;
    }

    const remainingDays = Math.max(
      1,
      (selectedLoan.totalInstallments || 60) - (selectedLoan.paidInstallments || 0)
    );
    const startDate = payDate ? new Date(`${payDate}T00:00:00`) : new Date();
    const dates: string[] = [];
    for (let i = 0; i < remainingDays; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      dates.push(d.toISOString().split("T")[0]);
    }
    return dates;
  }, [selectedLoan, payDate]);

  const visibleDates = showMoreDates ? loanDates : loanDates.slice(0, 1);

  const toggleDate = (date: string) => {
    setCustomPayAmount("");
    setSelectedDates((prev) =>
      prev.includes(date) ? prev.filter((d) => d !== date) : [...prev, date]
    );
  };

  const toggleAllVisible = () => {
    setCustomPayAmount("");
    const allSelected = visibleDates.every((d) => selectedDates.includes(d));
    if (allSelected) {
      setSelectedDates([]);
    } else {
      setSelectedDates(visibleDates);
    }
  };

  const arrearsSummary = useMemo(() => {
    if (!selectedLoan || !Array.isArray(selectedLoan.schedule)) {
      return {
        overdueCount: 0,
        overdueInstallmentTotal: 0,
        accruedLateInterest: 0,
        totalArrearsDue: 0,
        scheduleMap: new Map<string, { unpaid: number; di: number; status: string }>(),
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const graceDays = selectedLoan.gracePeriodDays ?? 0;
    const lateRate = selectedLoan.lateInterestRate ?? 2;
    const calcType = selectedLoan.lateInterestCalculationType || "daily";
    const calcBase = selectedLoan.lateInterestCalculationBase || "overdue_installment";
    const lateEnabled = selectedLoan.lateInterestEnabled ?? true;

    let overdueCount = 0;
    let overdueInstallmentTotal = 0;
    let accruedLateInterest = 0;
    const scheduleMap = new Map<string, { unpaid: number; di: number; status: string }>();

    for (const s of selectedLoan.schedule) {
      if (s.status === "paid" || !s.dueDate) continue;
      const dueDate = new Date(s.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      const dateStr = dueDate.toISOString().split("T")[0];
      const unpaid = Math.max(0, (s.amount || 0) - (s.paidAmount || 0));

      let unpaidDI = Math.max(0, (s.lateInterestAmount || 0) - (s.lateInterestPaid || 0));
      if (lateEnabled && unpaid > 0 && today > dueDate) {
        const graceEnd = new Date(dueDate);
        graceEnd.setDate(graceEnd.getDate() + graceDays);
        if (today > graceEnd) {
          const overdueDays = Math.floor((today.getTime() - graceEnd.getTime()) / (1000 * 60 * 60 * 24));
          const divider = calcType === "daily" ? 1 : calcType === "weekly" ? 7 : 30;
          const base = calcBase === "outstanding_balance" ? selectedLoan.forwardBalance : unpaid;
          const calcDI = Math.round((base * (lateRate / 100) * (overdueDays / divider)) * 100) / 100;
          unpaidDI = Math.max(unpaidDI, calcDI);
        }
      }

      scheduleMap.set(dateStr, { unpaid, di: unpaidDI, status: s.status || "pending" });

      if (today > dueDate && unpaid > 0) {
        overdueCount++;
        overdueInstallmentTotal += unpaid;
        accruedLateInterest += unpaidDI;
      }
    }

    overdueInstallmentTotal = Math.round(overdueInstallmentTotal * 100) / 100;
    accruedLateInterest = Math.round(accruedLateInterest * 100) / 100;

    return {
      overdueCount,
      overdueInstallmentTotal,
      accruedLateInterest,
      totalArrearsDue: Math.round((overdueInstallmentTotal + accruedLateInterest) * 100) / 100,
      scheduleMap,
    };
  }, [selectedLoan]);

  const totals = useMemo(() => {
    if (!selectedLoan) {
      return {
        count: 0,
        totalCapital: 0,
        totalInterest: 0,
        totalDI: 0,
        calculatedBasePayment: 0,
        basePayment: 0,
        appliedDI: 0,
        appliedInstallment: 0,
        docCharge: 0,
        totalPayment: 0,
      };
    }

    const count = selectedDates.length;
    const scheduledCapital =
      Math.round(selectedLoan.capitalPerDay * count * 100) / 100;
    const scheduledInterest =
      Math.round(selectedLoan.interestPerDay * count * 100) / 100;
    const selectedDI = selectedDates.reduce((sum, d) => {
      const row = arrearsSummary.scheduleMap.get(d);
      return sum + (row ? row.di : selectedLoan.diPerDay);
    }, 0);
    const totalDI = Math.round((selectedDI > 0 ? selectedDI : arrearsSummary.accruedLateInterest) * 100) / 100;
    const calculatedBasePayment =
      Math.round((scheduledCapital + scheduledInterest + totalDI) * 100) / 100;

    const hasArrears = arrearsSummary.totalArrearsDue > 0 || arrearsSummary.overdueCount > 0;
    const isCustom = hasArrears && customPayAmount.trim() !== "";
    const basePayment = isCustom
      ? Math.max(0, Math.round((Number(customPayAmount) || 0) * 100) / 100)
      : calculatedBasePayment;

    // Waterfall preview: Late Interest (DI) first, then oldest installments
    const appliedDI = Math.min(basePayment, totalDI);
    const appliedInstallment = Math.max(0, Math.round((basePayment - appliedDI) * 100) / 100);

    const dailyTotal = selectedLoan.capitalPerDay + selectedLoan.interestPerDay;
    const capitalRatio = dailyTotal > 0 ? selectedLoan.capitalPerDay / dailyTotal : 1;
    const totalCapital = isCustom
      ? Math.round(appliedInstallment * capitalRatio * 100) / 100
      : scheduledCapital;
    const totalInterest = isCustom
      ? Math.max(0, Math.round((appliedInstallment - totalCapital) * 100) / 100)
      : scheduledInterest;

    const docChargePercent = selectedLoan.documentChargePercent ?? 10;
    const docCharge = selectedLoan.isFirstPayment
      ? Math.round(((selectedLoan.principalAmount || 0) * docChargePercent) / 100 * 100) / 100
      : 0;
    const totalPayment = Math.round((basePayment + docCharge) * 100) / 100;

    return {
      count,
      totalCapital,
      totalInterest,
      totalDI,
      calculatedBasePayment,
      basePayment,
      appliedDI,
      appliedInstallment,
      docCharge,
      totalPayment,
    };
  }, [selectedDates, selectedLoan, arrearsSummary, customPayAmount]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totals.basePayment <= 0) {
      toast.error("Please select an installment date or enter a payment amount.");
      return;
    }
    setSaving(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api";
      const userStr = localStorage.getItem("user") || sessionStorage.getItem("user");
      const user = userStr ? JSON.parse(userStr) : null;
      const employeeId = user?.id || user?._id;

      if (!employeeId) {
        toast.error("User not authenticated");
        setSaving(false);
        return;
      }

      const response = await fetch(`${apiUrl}/collections`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          loanId: selectedLoan._id,
          employeeId,
          amountPaid: totals.basePayment,
          paymentMethod: "cash",
          notes,
          installmentDates: selectedDates,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save payment");
      }

      const newPaidCount =
        selectedLoan.paidInstallments + selectedDates.length;
      const newBalance =
        data.loan?.remainingBalance !== undefined
          ? data.loan.remainingBalance
          : Math.max(
              0,
              Math.round((selectedLoan.forwardBalance - totals.basePayment) * 100) /
                100
            );

      const totalArrearsBefore = arrearsSummary.totalArrearsDue;
      const remainingArrears =
        totalArrearsBefore > 0
          ? Math.max(0, Math.round((totalArrearsBefore - totals.basePayment) * 100) / 100)
          : 0;
      const isPartialArrears =
        totalArrearsBefore > 0 && totals.basePayment < totalArrearsBefore;

      setSavedReceipt({
        receiptNo: data.collection.receiptNumber,
        customerName: selectedLoan.customerName,
        customerId: selectedLoan.customerId,
        customerPhone: selectedLoan.customerPhone,
        docNo: selectedLoan.docNo,
        payDate,
        capitalPaid: totals.totalCapital,
        interestPaid: totals.totalInterest,
        diPaid: data.collection?.lateInterestPaid ?? totals.appliedDI,
        todayPaid: data.collection?.totalReceived ?? totals.totalPayment,
        docCharge: data.collection?.documentChargeAmount ?? totals.docCharge,
        loanAmount: selectedLoan.loanAmount,
        installmentsLabel: `${newPaidCount}/${selectedLoan.totalInstallments}`,
        forwardBalance: newBalance,
        collectedBy: user?.name || user?.fullName || "Field Officer",
        totalArrearsBefore,
        remainingArrears,
        isPartialArrears,
      });

      toast.success("Payment saved successfully!");
    } catch (error) {
      console.error("Error saving payment:", error);
      toast.error(error instanceof Error ? error.message : "Failed to save payment");
    } finally {
      setSaving(false);
    }
  };

  const formatPhoneForWhatsApp = (phone: string): string => {
    // Remove all non-digit characters
    let cleaned = phone.replace(/\D/g, '');

    // If number starts with 0, replace with +94 (Sri Lanka country code)
    if (cleaned.startsWith('0')) {
      cleaned = '94' + cleaned.substring(1);
    }

    // If number doesn't start with country code, add +94
    if (!cleaned.startsWith('94')) {
      cleaned = '94' + cleaned;
    }

    return cleaned;
  };

  const shareOnWhatsApp = () => {
    if (!savedReceipt) return;
    const text = `
═══════════════════════════════════════════════════════════════
          LAEL Investment
          මයික්‍රෝෆයිනෑන්ස් පද්ධතිය
═══════════════════════════════════════════════════════════════
ගෙවීම් බිල්පත / PAYMENT RECEIPT
─────────────────────────────────────────────────────────────
බිල්පත් අංකය / Receipt No: ${savedReceipt.receiptNo}
දිනය / Date: ${savedReceipt.payDate}
─────────────────────────────────────────────────────────────
පාරිභෝගික විස්තර / CUSTOMER DETAILS
─────────────────────────────────────────────────────────────
නම / Name: ${savedReceipt.customerName}
අනන්‍ය අංකය / ID: ${savedReceipt.customerId}
ණය අංකය / Loan ID: ${savedReceipt.docNo}
දුරකථන / Phone: ${savedReceipt.customerPhone}
─────────────────────────────────────────────────────────────
ගෙවීම් විස්තර / PAYMENT DETAILS
─────────────────────────────────────────────────────────────
මුල් මුදල / Principal:           Rs. ${savedReceipt.capitalPaid.toFixed(2)}
සාමාන්‍ය පොලිය / Normal Interest:   Rs. ${savedReceipt.interestPaid.toFixed(2)}
පසුගිය පොලිය / Arrears Interest:  Rs. ${savedReceipt.diPaid.toFixed(2)}
විද්‍යාල ගාස්තු / Penalty:          Rs. 0.00
ලේඛන ගාස්තු / Document Charges:  Rs. ${savedReceipt.docCharge.toFixed(2)}
─────────────────────────────────────────────────────────────
මුළු ගෙවීම / TOTAL PAID:            Rs. ${savedReceipt.todayPaid.toFixed(2)}
─────────────────────────────────────────────────────────────
ගෙවීම් ක්‍රමය / Method: Cash
ගෙවීම් අන්තර්ගතය / Reference: TXN-${savedReceipt.receiptNo.replace('RCP-', '')}
─────────────────────────────────────────────────────────────
ණය සාරාංශය / LOAN SUMMARY
─────────────────────────────────────────────────────────────
මුල් ණය / Original:      Rs. ${savedReceipt.loanAmount.toLocaleString()}
ගෙවා ඇති / Paid:         Rs. ${(savedReceipt.loanAmount - savedReceipt.forwardBalance).toLocaleString()}
ඉතිරි / Outstanding:     Rs. ${savedReceipt.forwardBalance.toLocaleString()}
ඊළඟ ගෙවීම / Next:        Rs. ${savedReceipt.todayPaid.toFixed(2)}
─────────────────────────────────────────────────────────────
ගැටළු ඇත්නම් අප අමතන්න / Need help? Contact us:
📞 0719040639 | WhatsApp: 0713031236
─────────────────────────────────────────────────────────────
ස්තුතියි! / Thank You!
═══════════════════════════════════════════════════════════════
`;
    const formattedPhone = formatPhoneForWhatsApp(savedReceipt.customerPhone);
    window.open(
      `https://wa.me/${formattedPhone}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const downloadPdfBill = async () => {
    if (!savedReceipt) return;

    const isThermal = printFormat === "thermal";
    const doc = isThermal
      ? new jsPDF({ unit: "mm", format: [80, 185] })
      : new jsPDF({ unit: "mm", format: "a4" });

    const pageWidth = doc.internal.pageSize.getWidth();
    const marginX = isThermal ? 5 : 20;
    const contentWidth = pageWidth - marginX * 2;
    let y = isThermal ? 8 : 18;

    // Try embedding handshake logo
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = "/images/logo.jpg";
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        setTimeout(resolve, 1000);
      });
      if (img.complete && img.naturalWidth > 0) {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        let logoData: string | HTMLImageElement = img;
        if (ctx) {
          ctx.filter = "grayscale(100%) contrast(115%)";
          ctx.drawImage(img, 0, 0);
          logoData = canvas.toDataURL("image/jpeg", 0.9);
        }
        const logoSize = isThermal ? 12 : 16;
        doc.addImage(logoData, "JPEG", (pageWidth - logoSize) / 2, y, logoSize, logoSize);
        y += logoSize + (isThermal ? 3 : 4);
      }
    } catch {
      // Continue without logo if image loading fails
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(isThermal ? 14 : 18);
    doc.text("LAEL Investment", pageWidth / 2, y, { align: "center" });
    y += isThermal ? 5.5 : 7;
    doc.setFontSize(isThermal ? 10 : 12.5);
    doc.setFont("helvetica", "normal");
    doc.text("PAYMENT RECEIPT", pageWidth / 2, y, { align: "center" });
    y += isThermal ? 4 : 5.5;
    doc.line(marginX, y, pageWidth - marginX, y);
    y += isThermal ? 5.5 : 7.5;

    const addRow = (label: string, value: string, bold = false) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(isThermal ? 9.5 : 11.5);
      doc.text(label, marginX, y);
      doc.text(value, pageWidth - marginX, y, { align: "right", maxWidth: contentWidth * 0.6 });
      y += isThermal ? 5.6 : 7.2;
    };

    addRow("Receipt No:", savedReceipt.receiptNo, true);
    addRow("Date:", savedReceipt.payDate);
    addRow("Collected By:", savedReceipt.collectedBy, true);
    y += 1.5;
    doc.line(marginX, y, pageWidth - marginX, y);
    y += isThermal ? 4.5 : 6;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(isThermal ? 9.5 : 11.5);
    doc.text("CUSTOMER DETAILS", marginX, y);
    y += isThermal ? 4.5 : 6;
    addRow("Name:", savedReceipt.customerName);
    addRow("Customer ID:", savedReceipt.customerId);
    addRow("Loan No:", savedReceipt.docNo);
    addRow("Phone:", savedReceipt.customerPhone);
    y += 1.5;
    doc.line(marginX, y, pageWidth - marginX, y);
    y += isThermal ? 4.5 : 6;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(isThermal ? 9.5 : 11.5);
    doc.text("PAYMENT DETAILS", marginX, y);
    y += isThermal ? 4.5 : 6;
    addRow("Principal:", `Rs. ${savedReceipt.capitalPaid.toFixed(2)}`);
    addRow("Normal Interest:", `Rs. ${savedReceipt.interestPaid.toFixed(2)}`);
    addRow("Arrears Interest:", `Rs. ${savedReceipt.diPaid.toFixed(2)}`);
    if (savedReceipt.docCharge > 0) {
      addRow("Document Charge (1st Day):", `Rs. ${savedReceipt.docCharge.toFixed(2)}`);
    }
    y += 1;
    doc.line(marginX, y, pageWidth - marginX, y);
    y += isThermal ? 4.5 : 6;
    addRow("TOTAL PAID:", `Rs. ${savedReceipt.todayPaid.toFixed(2)}`, true);
    addRow("Method:", "Cash");
    addRow("Reference:", `TXN-${savedReceipt.receiptNo.replace("RCP-", "")}`);
    y += 1.5;
    doc.line(marginX, y, pageWidth - marginX, y);
    y += isThermal ? 4.5 : 6;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(isThermal ? 9.5 : 11.5);
    doc.text("LOAN SUMMARY", marginX, y);
    y += isThermal ? 4.5 : 6;
    addRow("Loan Amount:", `Rs. ${savedReceipt.loanAmount.toLocaleString()}`);
    addRow("Installments:", savedReceipt.installmentsLabel);
    if (savedReceipt.totalArrearsBefore && savedReceipt.totalArrearsBefore > 0) {
      addRow("Total Arrears (Before):", `Rs. ${savedReceipt.totalArrearsBefore.toFixed(2)}`);
      addRow(
        savedReceipt.isPartialArrears ? "Arrears Paid (Partial):" : "Arrears Paid (Full):",
        `Rs. ${Math.min(savedReceipt.totalArrearsBefore, savedReceipt.todayPaid - savedReceipt.docCharge).toFixed(2)}`
      );
      addRow("Remaining Arrears:", `Rs. ${(savedReceipt.remainingArrears || 0).toFixed(2)}`, true);
    }
    addRow("Forward Balance:", `Rs. ${savedReceipt.forwardBalance.toLocaleString()}`, true);
    y += isThermal ? 2.5 : 5;
    doc.line(marginX, y, pageWidth - marginX, y);
    y += isThermal ? 4.5 : 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(isThermal ? 7 : 9);
    doc.text("Contact: 0719040639 | WhatsApp: 0713031236", pageWidth / 2, y, { align: "center" });
    y += isThermal ? 4 : 5;
    doc.setFont("helvetica", "bold");
    doc.text("Thank You!", pageWidth / 2, y, { align: "center" });

    doc.save(`Receipt_${savedReceipt.receiptNo}_${printFormat}.pdf`);
    toast.success(`Downloaded Receipt_${savedReceipt.receiptNo}_${printFormat}.pdf`);
  };

  const openOfficialBill = (mode: "print" | "pdf") => {
    if (!savedReceipt) return;
    const isThermal = printFormat === "thermal";
    const win = window.open("", "_blank", isThermal ? "width=360,height=720" : "width=850,height=900");
    if (!win) {
      toast.error("Please allow popups to print/download the bill.");
      return;
    }

    const logoUrl = `${window.location.origin}/images/logo.jpg`;
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt ${savedReceipt.receiptNo}</title>
  <style>
    @page {
      size: ${isThermal ? "80mm auto" : "A4"};
      margin: ${isThermal ? "4mm" : "15mm"};
    }
    * { box-sizing: border-box; }
    body {
      font-family: ${isThermal ? "'Courier New', ui-monospace, monospace" : "system-ui, -apple-system, sans-serif"};
      margin: 0 auto;
      padding: ${isThermal ? "4px" : "24px"};
      width: ${isThermal ? "72mm" : "100%"};
      max-width: ${isThermal ? "72mm" : "700px"};
      color: #000000;
      background: #ffffff;
      font-size: ${isThermal ? "13px" : "15px"};
      line-height: 1.5;
    }
    .header { text-align: center; border-bottom: 1px dashed #000000; padding-bottom: 10px; margin-bottom: 10px; }
    .logo { width: ${isThermal ? "48px" : "64px"}; height: ${isThermal ? "48px" : "64px"}; border-radius: 50%; object-fit: cover; margin: 0 auto 6px; display: block; border: 1px solid #000000; filter: grayscale(100%) contrast(115%); }
    .company { font-size: ${isThermal ? "17px" : "22px"}; font-weight: 800; margin: 0; color: #000000; }
    .sub { font-size: ${isThermal ? "12px" : "13.5px"}; color: #262626; margin: 2px 0; }
    .title { font-size: ${isThermal ? "13px" : "15px"}; font-weight: 700; margin-top: 4px; letter-spacing: 0.5px; color: #000000; }
    .section { border-bottom: 1px dashed #000000; padding: 8px 0; }
    .sec-title { font-size: ${isThermal ? "11.5px" : "12.5px"}; font-weight: 700; color: #262626; text-transform: uppercase; margin-bottom: 4px; }
    .row { display: flex; justify-content: space-between; gap: 8px; margin: 4px 0; }
    .bold { font-weight: 700; }
    .total { font-size: ${isThermal ? "15.5px" : "18px"}; font-weight: 800; border-top: 1px solid #000000; padding-top: 6px; margin-top: 6px; }
    .footer { text-align: center; padding-top: 10px; font-size: ${isThermal ? "11.5px" : "13.5px"}; color: #262626; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <img src="${logoUrl}" alt="Logo" class="logo" />
    <p class="company">LAEL Investment</p>
    <p class="sub">මයික්‍රෝෆයිනෑන්ස් පද්ධතිය</p>
    <p class="title">ගෙවීම් බිල්පත / PAYMENT RECEIPT</p>
  </div>

  <div class="section">
    <div class="row"><span>Receipt No:</span><span class="bold">${savedReceipt.receiptNo}</span></div>
    <div class="row"><span>Date:</span><span>${savedReceipt.payDate}</span></div>
    <div class="row"><span>Collected By:</span><span class="bold">${savedReceipt.collectedBy}</span></div>
  </div>

  <div class="section">
    <div class="sec-title">Customer Details</div>
    <div class="row"><span>Name:</span><span class="bold">${savedReceipt.customerName}</span></div>
    <div class="row"><span>Customer ID:</span><span>${savedReceipt.customerId}</span></div>
    <div class="row"><span>Loan No:</span><span class="bold">${savedReceipt.docNo}</span></div>
    <div class="row"><span>Phone:</span><span>${savedReceipt.customerPhone}</span></div>
  </div>

  <div class="section">
    <div class="sec-title">Payment Details</div>
    <div class="row"><span>මුල් මුදල / Principal:</span><span>Rs. ${savedReceipt.capitalPaid.toFixed(2)}</span></div>
    <div class="row"><span>සාමාන්‍ය පොලිය / Normal Interest:</span><span>Rs. ${savedReceipt.interestPaid.toFixed(2)}</span></div>
    <div class="row"><span>පසුගිය පොලිය / Arrears Interest:</span><span>Rs. ${savedReceipt.diPaid.toFixed(2)}</span></div>
    ${savedReceipt.docCharge > 0 ? `<div class="row"><span>ලේඛන ගාස්තු / Doc Charge (1st Day):</span><span>Rs. ${savedReceipt.docCharge.toFixed(2)}</span></div>` : ""}
    <div class="row total"><span>මුළු ගෙවීම / TOTAL PAID:</span><span>Rs. ${savedReceipt.todayPaid.toFixed(2)}</span></div>
    <div class="row"><span>Method: Cash</span><span>Ref: TXN-${savedReceipt.receiptNo.replace("RCP-", "")}</span></div>
  </div>

  <div class="section">
    <div class="sec-title">Loan Summary</div>
    <div class="row"><span>Loan Amount:</span><span>Rs. ${savedReceipt.loanAmount.toLocaleString()}</span></div>
    <div class="row"><span>Installments:</span><span class="bold">${savedReceipt.installmentsLabel}</span></div>
    ${savedReceipt.totalArrearsBefore && savedReceipt.totalArrearsBefore > 0 ? `
      <div class="row"><span>Total Arrears (Before):</span><span>Rs. ${savedReceipt.totalArrearsBefore.toFixed(2)}</span></div>
      <div class="row"><span>${savedReceipt.isPartialArrears ? "Arrears Paid (Partial):" : "Arrears Paid (Full):"}</span><span>Rs. ${Math.min(savedReceipt.totalArrearsBefore, savedReceipt.todayPaid - savedReceipt.docCharge).toFixed(2)}</span></div>
      <div class="row bold"><span>Remaining Arrears:</span><span>Rs. ${(savedReceipt.remainingArrears || 0).toFixed(2)}</span></div>
    ` : ""}
    <div class="row bold"><span>Forward Balance:</span><span>Rs. ${savedReceipt.forwardBalance.toLocaleString()}</span></div>
  </div>

  <div class="footer">
    <div>Need help? 0719040639 | WhatsApp: 0713031236</div>
    <div class="bold" style="margin-top:4px;">ස්තුතියි! / Thank You!</div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
    if (mode === "pdf") {
      toast.info("Select 'Save as PDF' in the print dialog to download.");
    }
  };

  const generateReceiptContent = (collection: any) => {
    return `
═══════════════════════════════════════════════════════════════
          LAEL Investment
          මයික්‍රෝෆයිනෑන්ස් පද්ධතිය
═══════════════════════════════════════════════════════════════
ගෙවීම් බිල්පත / PAYMENT RECEIPT
─────────────────────────────────────────────────────────────
බිල්පත් අංකය / Receipt No: ${collection.receiptNumber}
දිනය / Date: ${collection.collectedAt ? new Date(collection.collectedAt).toLocaleDateString() : "-"}
─────────────────────────────────────────────────────────────
පාරිභෝගික විස්තර / CUSTOMER DETAILS
─────────────────────────────────────────────────────────────
නම / Name: ${collection.customerId?.fullName || "Unknown"}
ණය අංකය / Loan ID: ${collection.loanId?.loanId || "Unknown"}
─────────────────────────────────────────────────────────────
ගෙවීම් විස්තර / PAYMENT DETAILS
─────────────────────────────────────────────────────────────
ගෙවූ මුදල / Amount Paid: Rs. ${collection.amountPaid?.toLocaleString() || "0.00"}
ලේඛන ගාස්තු / Document Charges: Rs. ${collection.documentChargeAmount?.toLocaleString() || "0.00"}
─────────────────────────────────────────────────────────────
මුළු ගෙවීම / TOTAL PAID: Rs. ${collection.totalReceived?.toLocaleString() || collection.amountPaid?.toLocaleString()}
─────────────────────────────────────────────────────────────
ගෙවීම් ක්‍රමය / Method: ${collection.paymentMethod || "Cash"}
තත්වය / Status: ${collection.status || "Unknown"}
─────────────────────────────────────────────────────────────
ස්තුතියි! / Thank You!
═══════════════════════════════════════════════════════════════
`;
  };

  const downloadSingleReceipt = (collection: any) => {
    const receiptContent = generateReceiptContent(collection);
    const blob = new Blob([receiptContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Receipt_${collection.receiptNumber}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${collection.receiptNumber}`);
  };

  const printSingleReceipt = (collection: any) => {
    const receiptContent = generateReceiptContent(collection);
    const win = window.open("", "_blank", "width=420,height=720");
    if (!win) {
      toast.error("Please allow popups to print the receipt.");
      return;
    }

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt ${collection.receiptNumber}</title>
  <style>
    body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; margin: 0; padding: 16px; color: #0f172a; font-size: 12px; white-space: pre; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>${receiptContent}</body>
<script>window.onload = function() { window.print(); };</script>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  const downloadAllReceipts = () => {
    if (collectionHistory.length === 0) {
      toast.error("No receipts to download.");
      return;
    }

    let allReceipts = "";
    collectionHistory.forEach((c: any, index: number) => {
      allReceipts += generateReceiptContent(c);
      if (index < collectionHistory.length - 1) {
        allReceipts += "\n\n" + "=".repeat(60) + "\n\n";
      }
    });

    const blob = new Blob([allReceipts], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `All_Receipts_${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${collectionHistory.length} receipts`);
  };

  const printAllReceipts = () => {
    if (collectionHistory.length === 0) {
      toast.error("No receipts to print.");
      return;
    }

    let allReceipts = "";
    collectionHistory.forEach((c: any, index: number) => {
      allReceipts += generateReceiptContent(c);
      if (index < collectionHistory.length - 1) {
        allReceipts += "\n\n" + "=".repeat(60) + "\n\n";
      }
    });

    const win = window.open("", "_blank", "width=420,height=720");
    if (!win) {
      toast.error("Please allow popups to print the receipts.");
      return;
    }

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>All Receipts</title>
  <style>
    body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; margin: 0; padding: 16px; color: #0f172a; font-size: 12px; white-space: pre; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>${allReceipts}</body>
<script>window.onload = function() { window.print(); };</script>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
    toast.success(`Printing ${collectionHistory.length} receipts`);
  };

  return (
    <DashboardShell
      title="Collect Payment"
      subtitle="Daily collections, multi-installment entry & receipts"
      roleLabel="Employee"
      homeHref="/employee"
      bottomNavItems={employeeBottomNav}
      showBack
      breadcrumbs={[
        { label: "Employee Dashboard", href: "/employee" },
        { label: "Collect Payment" },
      ]}
    >
      {/* Top Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {TABS.map((tab) => (
          <Button
            key={tab}
            variant={activeTab === tab ? "primary" : "secondary"}
            size="sm"
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </Button>
        ))}
      </div>

      {/* 1. New Collection (Bilingual Multi-Installment Flow + Paid Details) */}
      {activeTab === "New Collection" && (
        <div className="max-w-2xl mx-auto">
          {savedReceipt ? (
            /* Paid Details Receipt Screen */
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Paid Details
                  </h2>
                  <p className="text-xs text-slate-500">
                    Payment receipt & updated loan balance
                  </p>
                </div>
                <Badge tone="emerald">Saved</Badge>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Successfully saved.</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Download className="w-3.5 h-3.5 text-emerald-600" />}
                  onClick={downloadPdfBill}
                >
                  Download PDF
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Printer className="w-3.5 h-3.5 text-slate-600" />}
                  onClick={() => openOfficialBill("print")}
                >
                  Print Bill
                </Button>
                <Button
                  variant="soft"
                  size="sm"
                  leftIcon={<MessageCircle className="w-3.5 h-3.5" />}
                  onClick={shareOnWhatsApp}
                >
                  WhatsApp
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => {
                    setSavedReceipt(null);
                    setCustomPayAmount("");
                    setSelectedDates([new Date().toISOString().split('T')[0]]);
                    setNotes("");
                  }}
                >
                  New Payment
                </Button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs">
                <span className="font-semibold text-slate-600">Paper Size (PDF & Print):</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPrintFormat("thermal")}
                    className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                      printFormat === "thermal"
                        ? "bg-emerald-600 text-white"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    Thermal (80mm)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintFormat("a4")}
                    className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                      printFormat === "a4"
                        ? "bg-emerald-600 text-white"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    A4 Size
                  </button>
                </div>
              </div>

              {/* Full Visible Payment Receipt / Bill (Black & White) */}
              <div className="rounded-2xl border border-black bg-white text-black overflow-hidden text-sm shadow-xs">
                {/* Bill Header */}
                <div className="bg-white border-b border-dashed border-black px-5 py-4 text-center space-y-1">
                  <div className="w-12 h-12 mx-auto rounded-full bg-white border border-black overflow-hidden">
                    <img
                      src="/images/logo.jpg"
                      alt="LAEL Investment Logo"
                      className="w-full h-full object-cover grayscale contrast-125"
                    />
                  </div>
                  <h3 className="text-lg font-extrabold text-black tracking-tight">
                    LAEL Investment
                  </h3>
                  <p className="text-xs font-medium text-neutral-700">
                    මයික්‍රෝෆයිනෑන්ස් පද්ධතිය
                  </p>
                  <p className="text-xs font-bold uppercase tracking-wider text-black pt-1">
                    ගෙවීම් බිල්පත / PAYMENT RECEIPT
                  </p>
                </div>

                {/* Receipt Meta */}
                <div className="px-5 py-3 border-b border-dashed border-black space-y-1 bg-white">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="text-neutral-600">Receipt No: </span>
                      <span className="font-mono font-bold text-black">{savedReceipt.receiptNo}</span>
                    </div>
                    <div>
                      <span className="text-neutral-600">Date: </span>
                      <span className="font-semibold text-black tabular-nums">{savedReceipt.payDate}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-neutral-600">Collected By: </span>
                    <span className="font-bold text-black">{savedReceipt.collectedBy}</span>
                  </div>
                </div>

                {/* Customer Details */}
                <div className="px-5 py-3 border-b border-dashed border-black space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-600">
                    Customer Details
                  </p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                    <div className="flex justify-between col-span-2 sm:col-span-1">
                      <span className="text-neutral-600">Name:</span>
                      <span className="font-semibold text-black">{savedReceipt.customerName}</span>
                    </div>
                    <div className="flex justify-between col-span-2 sm:col-span-1">
                      <span className="text-neutral-600">Customer ID:</span>
                      <span className="font-mono font-semibold text-black">{savedReceipt.customerId}</span>
                    </div>
                    <div className="flex justify-between col-span-2 sm:col-span-1">
                      <span className="text-neutral-600">Loan No:</span>
                      <span className="font-mono font-semibold text-black">{savedReceipt.docNo}</span>
                    </div>
                    <div className="flex justify-between col-span-2 sm:col-span-1">
                      <span className="text-neutral-600">Phone:</span>
                      <span className="font-semibold text-black tabular-nums">{savedReceipt.customerPhone}</span>
                    </div>
                  </div>
                </div>

                {/* Payment Details */}
                <div className="px-5 py-3 border-b border-dashed border-black space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-600">
                    Payment Details
                  </p>
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-neutral-700">මුල් මුදල / Principal</span>
                      <span className="font-semibold text-black tabular-nums">Rs. {savedReceipt.capitalPaid.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-700">සාමාන්‍ය පොලිය / Normal Interest</span>
                      <span className="font-semibold text-black tabular-nums">Rs. {savedReceipt.interestPaid.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-700">පසුගිය පොලිය / Arrears Interest</span>
                      <span className="font-semibold text-black tabular-nums">Rs. {savedReceipt.diPaid.toFixed(2)}</span>
                    </div>
                    {savedReceipt.docCharge > 0 && (
                      <div className="flex justify-between">
                        <span className="text-neutral-700">ලේඛන ගාස්තු / Document Charge (1st Day)</span>
                        <span className="font-semibold text-black tabular-nums">Rs. {savedReceipt.docCharge.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-black">
                      <span className="font-bold text-black">මුළු ගෙවීම / TOTAL PAID</span>
                      <span className="font-extrabold text-black text-base tabular-nums">Rs. {savedReceipt.todayPaid.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-neutral-600 pt-0.5">
                      <span>Method: Cash</span>
                      <span className="font-mono">Ref: TXN-{savedReceipt.receiptNo.replace("RCP-", "")}</span>
                    </div>
                  </div>
                </div>

                {/* Loan Summary */}
                <div className="px-5 py-3 border-b border-dashed border-black bg-white space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-600">
                    Loan Summary
                  </p>
                  <div className="flex justify-between">
                    <span className="text-neutral-700">Loan Amount</span>
                    <span className="font-semibold text-black tabular-nums">
                      Rs. {savedReceipt.loanAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-700">Installments</span>
                    <span className="font-bold text-black tabular-nums">{savedReceipt.installmentsLabel}</span>
                  </div>
                  {savedReceipt.totalArrearsBefore !== undefined && savedReceipt.totalArrearsBefore > 0 && (
                    <div className="pt-1.5 mt-1 border-t border-dashed border-neutral-400 space-y-1">
                      <div className="flex justify-between">
                        <span className="text-neutral-700">මුළු හිඟ මුදල / Total Arrears (Before)</span>
                        <span className="font-semibold text-black tabular-nums">
                          Rs. {savedReceipt.totalArrearsBefore.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-700">
                          {savedReceipt.isPartialArrears
                            ? "අද ගෙවූ හිඟ මුදල / Arrears Paid (Partial)"
                            : "අද ගෙවූ හිඟ මුදල / Arrears Paid (Full)"}
                        </span>
                        <span className="font-semibold text-black tabular-nums">
                          Rs. {Math.min(savedReceipt.totalArrearsBefore, savedReceipt.todayPaid - savedReceipt.docCharge).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-bold text-black">ඉතිරි හිඟ මුදල / Remaining Arrears</span>
                        <span className="font-bold text-black tabular-nums">
                          Rs. {(savedReceipt.remainingArrears || 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="flex justify-between pt-1">
                    <span className="font-bold text-black">ඉතිරි මුදල / Forward Balance</span>
                    <span className="font-extrabold text-black text-base tabular-nums">
                      Rs. {savedReceipt.forwardBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* Bill Footer */}
                <div className="px-5 py-3 text-center text-xs text-neutral-700 space-y-0.5 bg-white">
                  <p>Need help? Contact: 0719040639 | WhatsApp: 0713031236</p>
                  <p className="font-bold text-black">ස්තුතියි! / Thank You!</p>
                </div>
              </div>
            </div>
          ) : (
            /* New Payment Form */
            <form
              onSubmit={handleSave}
              className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-slate-900">
                  New Payment
                </h2>
                <Badge tone={allowedTimeWindow ? "emerald" : "rose"}>
                  <Clock className="w-3 h-3" />
                  {allowedTimeWindow ? "7:00 AM – 7:00 PM (Open)" : "Closed (7:00 AM – 7:00 PM)"}
                </Badge>
              </div>

              {!allowedTimeWindow && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200/80 text-xs text-rose-800">
                  <strong>Collection Closed:</strong> Payment entries are only allowed between 7:00 AM – 7:00 PM (Sri Lanka Time). Please try again during the collection window.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Search Customer ID / Loan ID / පාරිභෝගික අනන්‍ය අංකය / ණය අංකය
                  </label>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Enter Customer ID or Loan ID..."
                    disabled={!allowedTimeWindow}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                  />
                  {filteredLoans.length > 0 && searchQuery && (
                    <div className="mt-2 max-h-40 overflow-y-auto border border-slate-200 rounded-xl bg-white">
                      {filteredLoans.map((l) => (
                        <button
                          key={l._id}
                          type="button"
                          onClick={() => {
                            setSelectedLoanId(l._id);
                            setSearchQuery("");
                            setCustomPayAmount("");
                            setSelectedDates([new Date().toISOString().split('T')[0]]);
                          }}
                          className="w-full px-3 py-2 text-left hover:bg-slate-50 border-b border-slate-100 last:border-b-0 text-xs"
                        >
                          <div className="font-semibold text-slate-900">{l.customerName}</div>
                          <div className="text-slate-500">{l.customerId} · {l.id}</div>
                        </button>
                      ))}
                    </div>
                  )}
                  {!searchQuery && selectedLoan && (
                    <div className="mt-2 text-xs text-slate-500">
                      Selected: <span className="font-semibold text-slate-900">{selectedLoan.customerName}</span> ({selectedLoan.customerId} · {selectedLoan.id})
                    </div>
                  )}
                  {!searchQuery && !selectedLoan && (
                    <div className="mt-2 text-xs text-slate-500">
                      Loading loans...
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    Pay Date / ගෙවීම් දිනය
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      disabled={!allowedTimeWindow}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>

              {/* Arrears & Late Interest Banner */}
              {selectedLoan && (arrearsSummary.overdueCount > 0 || arrearsSummary.accruedLateInterest > 0) && (
                <div className="p-3.5 rounded-xl bg-rose-50/90 border border-rose-200 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-rose-900">
                      Arrears / හිඟ වාරික: {arrearsSummary.overdueCount} Day(s)
                    </span>
                    <span className="font-extrabold text-rose-700 tabular-nums">
                      Total Arrears Due: Rs. {arrearsSummary.totalArrearsDue.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-[11px] text-rose-800">
                    <span>Overdue Installments: <strong>Rs. {arrearsSummary.overdueInstallmentTotal.toFixed(2)}</strong></span>
                    <span>Late Interest / DI (Post-Grace): <strong>Rs. {arrearsSummary.accruedLateInterest.toFixed(2)}</strong></span>
                  </div>
                </div>
              )}

              {/* Installment Checkboxes Table */}
              <div className="border border-slate-200/80 rounded-xl overflow-hidden">
                <div className={`overflow-x-auto ${showMoreDates ? "max-h-96 overflow-y-auto" : ""}`}>
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10">
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600">
                        <th className="py-2.5 px-3 w-10">
                          <input
                            type="checkbox"
                            checked={
                              visibleDates.length > 0 &&
                              visibleDates.every((d) =>
                                selectedDates.includes(d)
                              )
                            }
                            onChange={toggleAllVisible}
                            disabled={!allowedTimeWindow}
                            aria-label="Select all visible installments"
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 disabled:bg-slate-100 disabled:cursor-not-allowed"
                          />
                        </th>
                        <th className="py-2.5 px-2">Date</th>
                        <th className="py-2.5 px-2 text-right">Capital</th>
                        <th className="py-2.5 px-2 text-right">Interest</th>
                        <th className="py-2.5 px-2 text-right">Total</th>
                        <th className="py-2.5 px-3 text-right">DI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedLoan ? visibleDates.map((date) => {
                        const checked = selectedDates.includes(date);
                        const schedRow = arrearsSummary.scheduleMap.get(date);
                        const rowDI = schedRow ? schedRow.di : selectedLoan.diPerDay;
                        const rowTotal =
                          selectedLoan.capitalPerDay +
                          selectedLoan.interestPerDay +
                          rowDI;
                        return (
                          <tr
                            key={date}
                            onClick={() => allowedTimeWindow && toggleDate(date)}
                            className={`transition-colors ${
                              checked
                                ? "bg-emerald-50/50"
                                : allowedTimeWindow ? "hover:bg-slate-50" : ""
                            } ${!allowedTimeWindow ? "opacity-60" : ""}`}
                          >
                            <td
                              className="py-2.5 px-3"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleDate(date)}
                                disabled={!allowedTimeWindow}
                                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 disabled:bg-slate-100 disabled:cursor-not-allowed"
                              />
                            </td>
                            <td className="py-2.5 px-2 font-semibold text-slate-800 tabular-nums">
                              {date}
                            </td>
                            <td className="py-2.5 px-2 text-right text-slate-700 tabular-nums">
                              {selectedLoan.capitalPerDay.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-2 text-right text-slate-700 tabular-nums">
                              {selectedLoan.interestPerDay.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-2 text-right font-bold text-slate-900 tabular-nums">
                              {rowTotal.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 text-right text-slate-600 tabular-nums">
                              {rowDI.toFixed(2)}
                            </td>
                          </tr>
                        );
                      }) : (
                        <tr>
                          <td colSpan={6} className="py-4 text-center text-slate-500">
                            Loading loan details...
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="p-2.5 bg-slate-50/70 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowMoreDates((v) => !v)}
                    disabled={!allowedTimeWindow}
                    rightIcon={
                      showMoreDates ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {showMoreDates ? "Show Less" : "Add More"}
                  </Button>
                </div>
              </div>

              {/* Totals Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Total Capital
                  </span>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {totals.totalCapital.toFixed(2)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Total Interest
                  </span>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {totals.totalInterest.toFixed(2)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[11px] font-medium text-slate-500 block">
                    Total DI / දඩ පොලී
                  </span>
                  <span className="text-sm font-bold text-slate-900 tabular-nums">
                    {totals.totalDI.toFixed(2)}
                  </span>
                </div>
                {selectedLoan?.isFirstPayment && (
                  <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/80">
                    <span className="text-[11px] font-semibold text-amber-800 block">
                      Doc Charge (1st Day / පළමු දිනය)
                    </span>
                    <span className="text-sm font-bold text-amber-900 tabular-nums">
                      {totals.docCharge.toFixed(2)}
                    </span>
                  </div>
                )}
                {(arrearsSummary.totalArrearsDue > 0 || arrearsSummary.overdueCount > 0) && (
                <div className="sm:col-span-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-semibold text-slate-800">
                      Amount Paying (Installment + DI) / ගෙවන මුදල (Rs.)
                    </label>
                    {customPayAmount !== "" && (
                      <button
                        type="button"
                        onClick={() => setCustomPayAmount("")}
                        className="text-[11px] font-semibold text-emerald-700 hover:underline"
                      >
                        Reset to Full (Rs. {totals.calculatedBasePayment.toFixed(2)})
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={customPayAmount}
                    onChange={(e) => setCustomPayAmount(e.target.value)}
                    placeholder={`Full amount: ${totals.calculatedBasePayment.toFixed(2)} (or enter partial amount)`}
                    disabled={!allowedTimeWindow}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 disabled:bg-slate-100"
                  />
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-600 pt-0.5">
                    <span>Late Interest (DI) First: <strong className="text-slate-900">Rs. {totals.appliedDI.toFixed(2)}</strong></span>
                    <span>Applied to Installments: <strong className="text-slate-900">Rs. {totals.appliedInstallment.toFixed(2)}</strong></span>
                    {arrearsSummary.totalArrearsDue > 0 && (
                      <span>
                        Remaining Arrears:{" "}
                        <strong className="text-rose-700">
                          Rs. {Math.max(0, arrearsSummary.totalArrearsDue - totals.basePayment).toFixed(2)}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>
                )}

                <div className="sm:col-span-2 p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 flex items-center justify-between">
                  <span className="font-bold text-emerald-900">
                    Total Payment
                  </span>
                  <span className="text-lg font-extrabold text-emerald-700 tabular-nums">
                    Rs. {totals.totalPayment.toFixed(2)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={!allowedTimeWindow}
                  placeholder="Optional collection note..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                />
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  isLoading={saving}
                  disabled={!allowedTimeWindow || saving}
                  leftIcon={<Save className="w-4 h-4" />}
                  className="w-full sm:w-auto"
                >
                  Save / සුරකින්න
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 2. Today's Collections */}
      {activeTab === "Today's Collections" && (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-x-auto">
          {collectionsLoading ? (
            <div className="p-6 text-center text-slate-500">Loading collections...</div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Loan ID</th>
                  <th className="py-3 px-4">Daily Payment</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {todayCollectionsList.map((item) => (
                  <tr
                    key={item._id}
                    className={`hover:bg-slate-50/80 ${!item.isPaid ? 'bg-rose-50/30' : ''}`}
                  >
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {item.customerName}
                    </td>
                    <td className="py-3 px-4 tabular-nums">{item.id}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 tabular-nums">
                      Rs. {item.dailyPayment.toFixed(2)}
                    </td>
                    <td className="py-3 px-4">
                      {item.isPaid ? (
                        <Badge tone="emerald">Paid</Badge>
                      ) : (
                        <Badge tone="rose">Unpaid</Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500 tabular-nums">
                      {item.payment?.collectedAt
                        ? new Date(item.payment.collectedAt).toLocaleTimeString()
                        : "-"}
                    </td>
                    <td className="py-3 px-4">
                      {!item.isPaid && (
                        <Button
                          variant="soft"
                          size="xs"
                          onClick={() => {
                            setSelectedLoanId(item._id);
                            setActiveTab("New Collection");
                          }}
                        >
                          Collect
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* 3. Collection History */}
      {activeTab === "Collection History" && (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-hidden">
          {historyLoading ? (
            <div className="p-6 text-center text-slate-500 text-xs">Loading collection history...</div>
          ) : collectionHistory.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-xs">No collection history found.</div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Receipt No</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Loan ID</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {collectionHistory.map((c: any) => (
                  <tr key={c._id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-semibold text-slate-900 tabular-nums">
                      {c.receiptNumber}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {c.customerId?.fullName || "Unknown"}
                    </td>
                    <td className="py-3 px-4 tabular-nums">
                      {c.loanId?.loanId || "Unknown"}
                    </td>
                    <td className="py-3 px-4 font-bold text-emerald-700 tabular-nums">
                      Rs. {c.totalReceived?.toLocaleString() || c.amountPaid?.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-slate-500 tabular-nums">
                      {c.collectedAt ? new Date(c.collectedAt).toLocaleString() : "-"}
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        tone={
                          c.status === "paid"
                            ? "emerald"
                            : c.status === "partial"
                            ? "amber"
                            : "rose"
                        }
                      >
                        {c.status || "Unknown"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* 4. Payment Receipts */}
      {activeTab === "Payment Receipts" && (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs text-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900">
              Payment Receipts
            </h3>
            {collectionHistory.length > 0 && (
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Download className="w-3.5 h-3.5 text-emerald-600" />}
                  onClick={() => downloadAllReceipts()}
                >
                  Download All
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Printer className="w-3.5 h-3.5 text-slate-600" />}
                  onClick={() => printAllReceipts()}
                >
                  Print All
                </Button>
              </div>
            )}
          </div>
          {historyLoading ? (
            <div className="p-6 text-center text-slate-500">Loading receipts...</div>
          ) : collectionHistory.length === 0 ? (
            <div className="p-6 text-center text-slate-500">No receipts found.</div>
          ) : (
            <div className="space-y-2">
              {collectionHistory.map((c: any) => (
                <div
                  key={c._id}
                  className="p-3.5 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-4 h-4 text-emerald-600" />
                    <div>
                      <p className="font-bold text-slate-900 tabular-nums">
                        {c.receiptNumber}
                      </p>
                      <p className="text-slate-500">
                        {c.customerId?.fullName || "Unknown"} · Rs. {c.totalReceived?.toLocaleString() || c.amountPaid?.toLocaleString()}
                      </p>
                      <p className="text-slate-400 text-[10px]">
                        {c.collectedAt ? new Date(c.collectedAt).toLocaleString() : "-"}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="xs"
                      leftIcon={<Download className="w-3 h-3 text-emerald-600" />}
                      onClick={() => downloadSingleReceipt(c)}
                    >
                      Download
                    </Button>
                    <Button
                      variant="secondary"
                      size="xs"
                      leftIcon={<Printer className="w-3 h-3 text-slate-600" />}
                      onClick={() => printSingleReceipt(c)}
                    >
                      Print
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}


    </DashboardShell>
  );
}

export default function EmployeeCollectPaymentPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading collections...</div>}>
      <EmployeeCollectPaymentContent />
    </Suspense>
  );
}
