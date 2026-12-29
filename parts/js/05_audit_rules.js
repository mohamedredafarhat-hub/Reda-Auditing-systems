/* ===== Shared audit rules: every built-in audit limit lives here. =====
   Change a number here, then rebuild: python3 build.py
   Ratios: 0.25 means 25%. Amounts are in EGP.
   Some on-screen Arabic/English labels quote a number; update the label too if you change that limit. */
const AUDIT_RULES={
  // ---- P&L (Audit Report page) ----
  pl:{
    // Expense far above (or far below) the median of the previous months
    spike:{months:6,minMonths:4,upTimes:3,upMinDiff:50000,downMinMedian:100000,downRatio:0.1},
    // Any revenue or expense account that moves this much against the previous month (from the Month divergence report).
    // minDiff leaves out very small amounts.
    monthChange:{percent:30,minDiff:5000},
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
    // Service charge: the month's amount in this balance sheet account, shared in proportion to gross pay
    serviceCharge:{account:'230021'},
    lowNet:{ratio:0.2},                   // net pay below this share of gross
    grossJump:{ratio:0.25,minDiff:1000},  // gross up or down against the previous month
    payrollVsPL:{percent:5},              // salary file against P&L payroll, highlighted above this
    zeroNet:{minMonths:2},                // net pay zero or negative in this many months
    noInsurance:{minMonths:3}             // paid without insurance in this many months
    ,titlePaySpread:{ratio:1.5,minEmployees:3} // highest pay / lowest pay within one job title
  }
};

/* ---- Balance sheet: complete rules (limits + logic). Add, edit or set on:false here.
   perMonth:true lists one row per month; otherwise consecutive months merge into one row.
   check(data, limits) returns [{acct, month, value, note}]. data.m = index of the selected month. ---- */
const bsRows=(d,f)=>d.accounts.map(f).filter(Boolean);
AUDIT_RULES.bs=[
 {on:true,ar:'عدم توازن الميزانية',en:'Out of balance',why:['الأصول لا تساوي الالتزامات، أو إجمالي المدين لا يساوي الدائن في الشهر، بأكثر من {tolerance} جنيه.','Assets differ from liabilities, or monthly debits from credits, by more than {tolerance}.'],limits:{tolerance:1},
  check:(d,L)=>{const out=[],gap=d.assets[d.m]-d.liab[d.m];
   if(Math.abs(gap)>L.tolerance)out.push({acct:'Assets − Liabilities',month:d.months[d.m],value:gap});
   for(let i=0;i<=d.m;i++)if(Math.abs(d.net[i])>L.tolerance)out.push({acct:'Debit − Credit',month:d.months[i],value:d.net[i]});return out}},
 {on:true,ar:'رصيد في الاتجاه العكسي',en:'Wrong-side balance',why:['رصيد الحساب سالب، أي عكس طبيعته.','The balance is negative, opposite to its normal side.'],limits:{tolerance:1},
  check:(d,L)=>bsRows(d,a=>a.bal[d.m]<-L.tolerance&&{acct:a.label,month:d.months[d.m],value:a.bal[d.m]})},
 {on:true,ar:'حركة غير معتادة',en:'Unusual movement',why:['الرصيد يبعد عن متوسط {months} شهور سابقة بأكثر من {minDiff} وبنسبة أكبر من {ratio}.','The balance is more than {minDiff} and {ratio} away from the previous {months}-month average.'],perMonth:true,limits:{months:3,ratio:0.3,minDiff:100000},
  check:(d,L)=>d.m<L.months?[]:bsRows(d,a=>{const avg=a.bal.slice(d.m-L.months,d.m).reduce((x,y)=>x+y,0)/L.months,df=a.bal[d.m]-avg;
   return Math.abs(df)>L.minDiff&&Math.abs(df)>L.ratio*Math.abs(avg)&&{acct:a.label,month:d.months[d.m],value:a.bal[d.m],avg,diff:df,pct:avg?df/Math.abs(avg)*100:null}})},
 {on:true,ar:'رصيد بدون حركة',en:'No movement',why:['الحساب عليه رصيد ولم يتحرك لمدة {months} شهور.','The balance has had no entries for {months} months.'],limits:{months:3,tolerance:1},
  check:(d,L)=>d.m+1<L.months?[]:bsRows(d,a=>{for(let i=d.m-L.months+1;i<=d.m;i++)if(a.dr[i]||a.cr[i])return null;
   return Math.abs(a.bal[d.m])>L.tolerance&&{acct:a.label,month:d.months[d.m],value:a.bal[d.m]}})},
 {on:true,ar:'حساب معلق به رصيد',en:'Suspense balance',why:['حساب معلق ما زال عليه رصيد.','A suspense account still has a balance.'],limits:{tolerance:1,nameHas:'suspense'},
  check:(d,L)=>bsRows(d,a=>a.name.toLowerCase().includes(L.nameHas)&&Math.abs(a.bal[d.m])>L.tolerance&&{acct:a.label,month:d.months[d.m],value:a.bal[d.m]})},
 {on:true,ar:'جودة البيانات',en:'Data quality',why:['مشكلة في بيانات الملف نفسه.','A problem in the source data.'],perMonth:true,limits:{},
  check:d=>d.issues.filter(x=>x.i<=d.m)}
];
const bsSum=(arr,m,n)=>arr.slice(m-n+1,m+1).reduce((x,y)=>x+y,0);
const bsHit=(d,a,value,note)=>({acct:a.label,month:d.months[d.m],value,note});
AUDIT_RULES.bs.push(
 {on:true,ar:'مديونيات وسلف بدون تحصيل',en:'Receivables and advances not collected',why:['الحساب زاد عليه مدين خلال {months} شهور والمحصل لا يتجاوز {maxCollectedRatio} من الرصيد.','Debits were added over {months} months and collections are at most {maxCollectedRatio} of the balance.'],limits:{months:3,minBalance:10000,maxCollectedRatio:0.1,groupHas:'receivable',nameHas:'advance'},
  check:(d,L)=>d.m+1<L.months?[]:bsRows(d,a=>a.asset&&(a.group.toLowerCase().includes(L.groupHas)||a.name.toLowerCase().includes(L.nameHas))&&a.bal[d.m]>L.minBalance&&bsSum(a.dr,d.m,L.months)>0&&bsSum(a.cr,d.m,L.months)<=L.maxCollectedRatio*a.bal[d.m]&&bsHit(d,a,a.bal[d.m]))},
 {on:true,ar:'مصروف مقدم لا يُستهلك',en:'Prepaid not being expensed',why:['مصروف مقدم لم يُستهلك منه شيء لمدة {months} شهور.','Nothing was expensed from this prepayment for {months} months.'],limits:{months:3,minBalance:10000,groupHas:'prepaid',skipName:'advance'},
  check:(d,L)=>d.m+1<L.months?[]:bsRows(d,a=>a.asset&&a.group.toLowerCase().includes(L.groupHas)&&!a.name.toLowerCase().includes(L.skipName)&&a.bal[d.m]>L.minBalance&&bsSum(a.cr,d.m,L.months)===0&&bsHit(d,a,a.bal[d.m]))},
 {on:true,ar:'مستحقات لم تُسدد',en:'Accruals not cleared',why:['المستحق زاد خلال {months} شهور بدون أي سداد.','The accrual grew over {months} months with no payments.'],limits:{months:3,minBalance:10000,groupHas:'accrual'},
  check:(d,L)=>d.m+1<L.months?[]:bsRows(d,a=>!a.asset&&a.group.toLowerCase().includes(L.groupHas)&&a.bal[d.m]>L.minBalance&&bsSum(a.cr,d.m,L.months)>0&&bsSum(a.dr,d.m,L.months)===0&&bsHit(d,a,a.bal[d.m]))},
 {on:true,ar:'أرصدة الشركات الشقيقة',en:'Sister entity balances',why:['رصيد كبير (أكثر من {largeBalance}) أو تغير كبير عن الشهر السابق، يحتاج مطابقة.','A large balance (over {largeBalance}) or a big monthly change; confirm with the other entity.'],limits:{groupHas:'sister',largeBalance:500000,ratio:0.3,minDiff:100000},
  check:(d,L)=>bsRows(d,a=>{if(!a.group.toLowerCase().includes(L.groupHas))return null;const v=a.bal[d.m],p=d.m?a.bal[d.m-1]:a.open,df=v-p;
   return(Math.abs(v)>L.largeBalance||(Math.abs(df)>L.minDiff&&Math.abs(df)>L.ratio*Math.abs(p)))&&bsHit(d,a,v,(df>0?'+':'')+Math.round(df).toLocaleString('en-US'))})},
 {on:true,ar:'حركة منفردة كبيرة',en:'Large single movement',why:['حركة الشهر أكبر من {times} أضعاف متوسط {months} شهور سابقة.','The month’s movement is over {times} times the previous {months}-month average.'],perMonth:true,limits:{months:6,times:3,minAmount:100000},
  check:(d,L)=>d.m<L.months?[]:bsRows(d,a=>{const size=i=>Math.max(Math.abs(a.dr[i]),Math.abs(a.cr[i]));let t=0;for(let i=d.m-L.months;i<d.m;i++)t+=size(i);
   return size(d.m)>L.minAmount&&size(d.m)>L.times*(t/L.months)&&bsHit(d,a,size(d.m))})},
 {on:true,ar:'قيد معكوس في الشهر التالي',en:'Reversal of previous month',why:['حركة هذا الشهر تعكس حركة الشهر السابق تقريبًا.','This month’s movement roughly cancels last month’s.'],perMonth:true,limits:{minAmount:100000,tolerance:0.02},
  check:(d,L)=>!d.m?[]:bsRows(d,a=>{const n=a.dr[d.m]-a.cr[d.m],p=a.dr[d.m-1]-a.cr[d.m-1];
   return Math.abs(p)>L.minAmount&&n*p<0&&Math.abs(n+p)<=L.tolerance*Math.abs(p)&&bsHit(d,a,n)})},
 {on:true,ar:'مبالغ صحيحة مستديرة',en:'Large round amounts',why:['مبلغ كبير ومستدير، قد يكون تقديرًا بدون مستند.','A large round amount that may be an unsupported estimate.'],perMonth:true,limits:{minAmount:100000,multiple:1000},
  check:(d,L)=>bsRows(d,a=>{const v=[a.dr[d.m],a.cr[d.m]].find(x=>x>=L.minAmount&&x%L.multiple===0);return!!v&&bsHit(d,a,v)})}
);
