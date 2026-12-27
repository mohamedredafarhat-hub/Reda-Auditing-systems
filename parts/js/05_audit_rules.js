/* ===== Shared audit rules: every built-in audit limit lives here. =====
   Change a number here, then rebuild: python3 build.py
   Ratios: 0.25 means 25%. Amounts are in EGP.
   Some on-screen Arabic/English labels quote a number; update the label too if you change that limit. */
const AUDIT_RULES={
  // ---- P&L (Audit Report page) ----
  pl:{
    // Expense far above (or far below) the median of the previous months
    spike:{months:6,minMonths:4,upTimes:3,upMinDiff:50000,downMinMedian:100000,downRatio:0.1},
    // A single large negative entry
    negativeEntry:{below:-100000},
    // Hotel revenue moves more than this percent against the previous month
    revenueSwing:{percent:20},
    // A revenue account with enough history that has had no posting for some months
    stoppedPosting:{minPostedMonths:6,silentMonths:2},
    // Transfers between departments that do not net to zero
    unbalancedTransfers:{tolerance:100},
    // Revenue under budget
    revenueUnderBudget:{minBudget:100000,ratio:0.8},
    // Expense over budget
    expenseOverBudget:{ratio:1.25,minDiff:50000},
    // Rows shown per finding type before "show all"
    display:{topPerType:12}
  },
  // ---- Salaries page ----
  salaries:{
    lowNet:{ratio:0.2},                   // net pay below this share of gross
    grossJump:{ratio:0.25,minDiff:1000},  // gross up or down against the previous month
    payrollVsPL:{percent:5},              // salary file against P&L payroll, highlighted above this
    zeroNet:{minMonths:2},                // net pay zero or negative in this many months
    noInsurance:{minMonths:3}             // paid without insurance in this many months
    ,titlePaySpread:{ratio:1.5,minEmployees:3} // highest pay / lowest pay within one job title
  }
};
