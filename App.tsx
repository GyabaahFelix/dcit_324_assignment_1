import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  ScrollView, 
  SafeAreaView, 
  TouchableOpacity, 
  StatusBar,
  Dimensions,
  Platform,
  Modal,
  TextInput,
  ActivityIndicator,
  FlatList
} from 'react-native';
import { 
  Feather, 
  Ionicons, 
  MaterialCommunityIcons, 
  FontAwesome5 
} from '@expo/vector-icons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Mock Data Types
interface Transaction {
  id: string;
  title: string;
  category: 'Salary' | 'Transfer' | 'Bill' | 'Refund' | 'Investment';
  amount: number;
  date: string;
  isDebit: boolean;
  status: 'Completed' | 'Pending' | 'Failed';
}

interface Bill {
  id: string;
  name: string;
  dueDate: string;
  amount: number;
  category: 'Electricity' | 'Water' | 'Internet' | 'Insurance';
  isPaid: boolean;
}

interface Contact {
  id: string;
  name: string;
  phone: string;
  avatarColor: string;
  initials: string;
}

export default function App() {
  // Global Spendable & Locked Cash State
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [billsSorted, setBillsSorted] = useState(true);
  const [spendableCash, setSpendableCash] = useState(3000);
  const [lockedCash, setLockedCash] = useState(1500);

  // Bottom Sheet Drawers State
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'send' | 'bills' | 'statement'>('none');

  // Custom states for Send Money
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [sendAmount, setSendAmount] = useState<string>('');
  const [sendState, setSendState] = useState<'idle' | 'processing' | 'success'>('idle');
  const [sendError, setSendError] = useState<string>('');

  // Custom states for Bills
  const [payingBillId, setPayingBillId] = useState<string | null>(null);
  const [billError, setBillError] = useState<string>('');

  // Custom states for Statement
  const [statementSearch, setStatementSearch] = useState('');
  const [statementCategory, setStatementCategory] = useState('All');
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  // Dynamic Lists with Initial Data
  const [contacts] = useState<Contact[]>([
    { id: 'c1', name: 'Thomas Partey', phone: '+233 24 555 1234', avatarColor: '#EF4444', initials: 'TP' },
    { id: 'c2', name: 'Mohammed Kudus', phone: '+233 55 987 6543', avatarColor: '#3B82F6', initials: 'MK' },
    { id: 'c3', name: 'Andre Ayew', phone: '+233 20 111 2233', avatarColor: '#10B981', initials: 'AA' },
    { id: 'c4', name: 'Salis Samed', phone: '+233 27 444 8899', avatarColor: '#F59E0B', initials: 'SS' },
    { id: 'c5', name: 'Inaki Williams', phone: '+233 24 777 6655', avatarColor: '#8B5CF6', initials: 'IW' },
  ]);

  const [bills, setBills] = useState<Bill[]>([
    { id: 'b1', name: 'Electricity Bill (GRIDCo)', dueDate: 'In 3 days', amount: 140, category: 'Electricity', isPaid: false },
    { id: 'b2', name: 'Ghana Water Grid', dueDate: 'In 5 days', amount: 65, category: 'Water', isPaid: false },
    { id: 'b3', name: 'Surfline Internet LTE', dueDate: 'In 8 days', amount: 195, category: 'Internet', isPaid: false },
    { id: 'b4', name: 'Metropolitan Health Cover', dueDate: 'In 15 days', amount: 320, category: 'Insurance', isPaid: true }
  ]);

  const [transactions, setTransactions] = useState<Transaction[]>([
    { id: 't1', title: 'Salary from TechCorp', category: 'Salary', amount: 5000, date: '2026-07-01', isDebit: false, status: 'Completed' },
    { id: 't2', title: 'Electricity Bill Payment', category: 'Bill', amount: 150, date: '2026-06-28', isDebit: true, status: 'Completed' },
    { id: 't3', title: 'Transfer to Thomas Partey', category: 'Transfer', amount: 200, date: '2026-06-25', isDebit: true, status: 'Completed' },
    { id: 't4', title: 'Internet Service', category: 'Bill', amount: 180, date: '2026-06-20', isDebit: true, status: 'Completed' }
  ]);

  // Send Money Keypad Press Handler
  const handleKeypadPress = (val: string) => {
    if (sendState !== 'idle') return;
    setSendError('');

    if (val === 'C') {
      setSendAmount('');
      return;
    }
    if (val === 'back') {
      setSendAmount(prev => prev.slice(0, -1));
      return;
    }
    if (val === '.') {
      if (sendAmount.includes('.')) return;
      if (sendAmount === '') {
        setSendAmount('0.');
        return;
      }
    }

    if (sendAmount.includes('.')) {
      const parts = sendAmount.split('.');
      if (parts[1] && parts[1].length >= 2) return;
    }

    if (parseFloat(sendAmount + val) > 99999) return;
    setSendAmount(prev => prev + val);
  };

  // Process Send Money
  const executeSendMoney = () => {
    if (!selectedContact) {
      setSendError('Please select a recipient');
      return;
    }
    const parsed = parseFloat(sendAmount);
    if (isNaN(parsed) || parsed <= 0) {
      setSendError('Please enter a valid amount');
      return;
    }
    if (parsed > spendableCash) {
      setSendError('Insufficient funds. Spendable limit: GHS ' + spendableCash);
      return;
    }

    setSendState('processing');
    setTimeout(() => {
      setSpendableCash(prev => prev - parsed);
      
      const newTx: Transaction = {
        id: 'txn-' + Date.now(),
        title: 'Transfer to ' + selectedContact.name,
        category: 'Transfer',
        amount: parsed,
        date: new Date().toISOString().split('T')[0],
        isDebit: true,
        status: 'Completed'
      };

      setTransactions(prev => [newTx, ...prev]);
      setSendState('success');

      setTimeout(() => {
        // Reset states
        setSendAmount('');
        setSelectedContact(null);
        setSendState('idle');
        setActiveDrawer('none');
      }, 1800);
    }, 1500);
  };

  // Process Bill Payment
  const executePayBill = (bill: Bill) => {
    if (bill.amount > spendableCash) {
      setBillError('Insufficient spendable cash (GHS ' + spendableCash.toFixed(2) + ') to pay GHS ' + bill.amount);
      setTimeout(() => setBillError(''), 4000);
      return;
    }

    setPayingBillId(bill.id);
    setBillError('');

    setTimeout(() => {
      setSpendableCash(prev => prev - bill.amount);
      setBills(prev => prev.map(b => b.id === bill.id ? { ...b, isPaid: true } : b));

      const newTx: Transaction = {
        id: 'txn-' + Date.now(),
        title: bill.name + ' Payment',
        category: 'Bill',
        amount: bill.amount,
        date: new Date().toISOString().split('T')[0],
        isDebit: true,
        status: 'Completed'
      };

      setTransactions(prev => [newTx, ...prev]);
      setPayingBillId(null);
    }, 1200);
  };

  // Statement PDF Export simulation
  const executePdfExport = () => {
    setIsExporting(true);
    setTimeout(() => {
      setIsExporting(false);
      setExportSuccess(true);
      setTimeout(() => {
        setExportSuccess(false);
      }, 2000);
    }, 1500);
  };

  // Filter transaction list
  const filteredTx = transactions.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(statementSearch.toLowerCase());
    const matchesCategory = statementCategory === 'All' || t.category === statementCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f4f6f8" />

      {/* Main App Feed */}
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER SECTION */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greetingText}>Good morning</Text>
            <Text style={styles.userNameText}>Jordan Ayew</Text>
          </View>
          
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.notificationBtn} activeOpacity={0.7}>
              <View style={styles.bellWrapper}>
                <Feather name="bell" size={24} color="#0F172A" />
                <View style={styles.bellBadge} />
              </View>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.avatarBtn} activeOpacity={0.8}>
              <View style={styles.avatarCircle} />
            </TouchableOpacity>
          </View>
        </View>

        {/* FREE SPENDABLE CASH CARD */}
        <View style={styles.spendableCard}>
          <View style={styles.spendableCardHeader}>
            <View>
              <Text style={styles.spendableLabel}>Free spendable cash</Text>
              <View style={styles.cashAmountRow}>
                <Text style={styles.currencySymbol}>GHS </Text>
                <Text style={styles.cashAmountMain}>
                  {balanceVisible ? spendableCash.toLocaleString() : '••••'}
                </Text>
                {balanceVisible && <Text style={styles.cashAmountSub}>.00</Text>}
              </View>
            </View>
            
            {/* Contactless waves icon pointing to the right */}
            <TouchableOpacity 
              onPress={() => setBalanceVisible(!balanceVisible)}
              style={styles.contactlessBtn}
              activeOpacity={0.7}
            >
              <Ionicons name="wifi-sharp" size={26} color="#ffffff" style={styles.contactlessIcon} />
            </TouchableOpacity>
          </View>

          {/* Sorted Bills checkmark pill */}
          <TouchableOpacity 
            style={[styles.sortedBillsPill, !billsSorted && styles.sortedBillsPillInactive]}
            onPress={() => setBillsSorted(!billsSorted)}
            activeOpacity={0.8}
          >
            <Feather 
              name={billsSorted ? "check" : "alert-circle"} 
              size={15} 
              color="#ffffff" 
              style={styles.pillCheckIcon} 
            />
            <Text style={styles.pillText}>
              {billsSorted ? 'Your bills are already sorted' : 'You have bills to sort'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* LOCKED SAFE WALLET CARD */}
        <View style={styles.lockedCard}>
          <View style={styles.lockedIconContainer}>
            <MaterialCommunityIcons name="wallet-outline" size={28} color="#0D7A5C" />
            <View style={styles.safeLatch} />
          </View>
          
          <View style={styles.lockedDetails}>
            <Text style={styles.lockedLabel} numberOfLines={1}>
              Locked safe wallet · reserved for bills
            </Text>
            <Text style={styles.lockedAmount}>
              GHS {balanceVisible ? lockedCash.toLocaleString() + '.00' : '••••••'}
            </Text>
          </View>
        </View>

        {/* QUICK ACTIONS ROW */}
        <View style={styles.actionsContainer}>
          {/* Action 1: Send Money */}
          <TouchableOpacity 
            style={styles.actionCard} 
            activeOpacity={0.8}
            onPress={() => setActiveDrawer('send')}
          >
            <View style={[styles.actionIconWrapper, { backgroundColor: '#FEECEB' }]}>
              <Feather name="send" size={20} color="#EA594E" style={styles.sendIconRotate} />
            </View>
            <Text style={styles.actionText}>Send money</Text>
          </TouchableOpacity>

          {/* Action 2: Bills */}
          <TouchableOpacity 
            style={styles.actionCard} 
            activeOpacity={0.8}
            onPress={() => setActiveDrawer('bills')}
          >
            <View style={[styles.actionIconWrapper, { backgroundColor: '#E6F5F1' }]}>
              <Feather name="file-text" size={20} color="#0D7A5C" />
            </View>
            <Text style={styles.actionText}>Bills</Text>
          </TouchableOpacity>

          {/* Action 3: Statement */}
          <TouchableOpacity 
            style={styles.actionCard} 
            activeOpacity={0.8}
            onPress={() => setActiveDrawer('statement')}
          >
            <View style={[styles.actionIconWrapper, { backgroundColor: '#FDF2E2' }]}>
              <Ionicons name="newspaper-outline" size={20} color="#E39B32" />
            </View>
            <Text style={styles.actionText}>Statement</Text>
          </TouchableOpacity>
        </View>

        {/* SALARY PROGRESS BAR */}
        <View style={styles.salaryCard}>
          <View style={styles.salaryHeader}>
            <View style={styles.salaryIconCircle}>
              <Feather name="rotate-cw" size={16} color="#0D7A5C" />
            </View>
            <View style={styles.salaryTextContainer}>
              <Text style={styles.salaryTitle}>Salary from TechCorp</Text>
              <Text style={styles.salarySubtitle}>
                Expected in 13 days · GHS 5,000
              </Text>
            </View>
          </View>
          
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: '35%' }]} />
          </View>
        </View>

        {/* YOUR BILLS THIS MONTH HEADER */}
        <View style={styles.billsSectionHeader}>
          <Text style={styles.billsSectionTitle}>Your bills this month</Text>
          <TouchableOpacity style={styles.seeAllBtn} activeOpacity={0.6} onPress={() => setActiveDrawer('bills')}>
            <Text style={styles.seeAllText}>See all</Text>
            <Feather name="chevron-down" size={16} color="#0D7A5C" />
          </TouchableOpacity>
        </View>

        {/* PIXEL-PERFECT FADED PLACEHOLDER FROM FIGMA SPEC */}
        <View style={styles.fadedPlaceholder}>
          <View style={styles.placeholderRow}>
            {/* Soft Green Mint Checkmark circle matching Figma design */}
            <View style={styles.placeholderIconContainer}>
              <Feather name="check" size={30} color="#A624A" />
            </View>
            <View style={styles.placeholderLines}>
              <View style={[styles.placeholderLine, { width: '60%' }]} />
              <View style={[styles.placeholderLine, { width: '40%', height: 8, marginTop: 6 }]} />
            </View>
            <View style={styles.placeholderAmount} />
          </View>
          <View style={styles.placeholderFadeOverlay} />
        </View>

      </ScrollView>

      {/* ---------------- DRAWERS MODAL PORTALS ---------------- */}

      {/* 1. SEND MONEY DRAWERS */}
      <Modal
        visible={activeDrawer === 'send'}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setActiveDrawer('none')}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity 
            style={styles.modalDismissOverlay} 
            activeOpacity={1} 
            onPress={() => setActiveDrawer('none')} 
          />
          <View style={styles.drawerPanel}>
            <View style={styles.drawerHandle} />
            
            <View style={styles.drawerHeader}>
              <Text style={styles.drawerTitle}>Send Money</Text>
              <TouchableOpacity onPress={() => setActiveDrawer('none')}>
                <Feather name="x" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            {sendState === 'idle' && (
              <View style={styles.drawerContent}>
                {/* Recipients horizontal scroll */}
                <Text style={styles.drawerSectionLabel}>SELECT RECIPIENT</Text>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false} 
                  style={styles.contactsScroll}
                >
                  {contacts.map((contact) => {
                    const isSelected = selectedContact?.id === contact.id;
                    return (
                      <TouchableOpacity
                        key={contact.id}
                        onPress={() => setSelectedContact(contact)}
                        style={[
                          styles.contactPillBtn, 
                          isSelected && styles.contactPillBtnActive
                        ]}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.contactAvatar, { backgroundColor: contact.avatarColor }]}>
                          <Text style={styles.contactInitials}>{contact.initials}</Text>
                        </View>
                        <Text style={styles.contactName} numberOfLines={1}>
                          {contact.name.split(' ')[0]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Amount display card */}
                <View style={styles.inputDisplayCard}>
                  <Text style={styles.inputDisplayLabel}>Enter Amount</Text>
                  <View style={styles.inputAmountContainer}>
                    <Text style={styles.inputGhsSymbol}>GHS</Text>
                    <Text style={styles.inputAmountValue}>{sendAmount || '0'}</Text>
                    {!sendAmount.includes('.') && <Text style={styles.inputAmountDecimals}>.00</Text>}
                  </View>
                  {sendError ? <Text style={styles.errorText}>{sendError}</Text> : null}
                  {selectedContact ? (
                    <Text style={styles.sendRecipientConfirm}>
                      Sending to <Text style={{fontWeight: '700'}}>{selectedContact.name}</Text>
                    </Text>
                  ) : null}
                </View>

                {/* Numeric Keypad Grid */}
                <View style={styles.keypadContainer}>
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'].map((key) => (
                    <TouchableOpacity
                      key={key}
                      onPress={() => handleKeypadPress(key)}
                      style={styles.keypadKey}
                      activeOpacity={0.6}
                    >
                      {key === 'back' ? (
                        <Text style={styles.keypadClearText}>Clear</Text>
                      ) : (
                        <Text style={styles.keypadKeyText}>{key}</Text>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Send Button */}
                <TouchableOpacity
                  onPress={executeSendMoney}
                  disabled={!selectedContact || !sendAmount}
                  style={[
                    styles.primarySubmitBtn, 
                    (!selectedContact || !sendAmount) && styles.primarySubmitBtnDisabled
                  ]}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primarySubmitBtnText}>Send Money</Text>
                  <Feather name="arrow-right" size={18} color="#ffffff" style={{marginLeft: 8}} />
                </TouchableOpacity>
              </View>
            )}

            {sendState === 'processing' && (
              <View style={styles.statusViewContainer}>
                <ActivityIndicator size="large" color="#0D7A5C" />
                <Text style={styles.statusViewTitle}>Authorizing Transfer</Text>
                <Text style={styles.statusViewSubtitle}>
                  Securing GHS {parseFloat(sendAmount).toLocaleString()} with banking channels...
                </Text>
              </View>
            )}

            {sendState === 'success' && (
              <View style={styles.statusViewContainer}>
                <View style={styles.statusSuccessCircle}>
                  <Feather name="check" size={36} color="#0D7A5C" />
                </View>
                <Text style={styles.statusViewTitle}>Transfer Successful!</Text>
                <Text style={styles.statusViewSubtitle}>
                  GHS {parseFloat(sendAmount).toLocaleString()} successfully sent to {selectedContact?.name}.
                </Text>
                <Text style={styles.refNumberText}>
                  Ref: TXN-{Math.floor(100000 + Math.random() * 900000)}
                </Text>
              </View>
            )}

          </View>
        </View>
      </Modal>

      {/* 2. BILLS DRAWER */}
      <Modal
        visible={activeDrawer === 'bills'}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setActiveDrawer('none')}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity 
            style={styles.modalDismissOverlay} 
            activeOpacity={1} 
            onPress={() => setActiveDrawer('none')} 
          />
          <View style={styles.drawerPanel}>
            <View style={styles.drawerHandle} />
            
            <View style={styles.drawerHeader}>
              <View>
                <Text style={styles.drawerTitle}>Manage Bills</Text>
                <Text style={styles.drawerSubheading}>Avoid delays, complete bills instantly</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveDrawer('none')}>
                <Feather name="x" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.drawerContent}>
              {billError ? <Text style={styles.billErrorText}>{billError}</Text> : null}
              
              <ScrollView showsVerticalScrollIndicator={false} style={{maxHeight: SCREEN_HEIGHT * 0.4}}>
                {bills.map((bill) => {
                  const isPaying = payingBillId === bill.id;
                  return (
                    <View key={bill.id} style={styles.billItemRow}>
                      <View style={{flex: 1, paddingRight: 10}}>
                        <View style={{flexDirection: 'row', alignItems: 'center'}}>
                          <Text style={styles.billItemName} numberOfLines={1}>{bill.name}</Text>
                          {bill.isPaid && (
                            <View style={styles.paidBadge}>
                              <Text style={styles.paidBadgeText}>Paid</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.billItemDetail}>Due {bill.dueDate} · GHS {bill.amount.toFixed(2)}</Text>
                      </View>

                      {bill.isPaid ? (
                        <View style={styles.billCheckOkCircle}>
                          <Feather name="check" size={16} color="#0D7A5C" />
                        </View>
                      ) : (
                        <TouchableOpacity
                          onPress={() => executePayBill(bill)}
                          disabled={payingBillId !== null}
                          style={styles.billPayActionBtn}
                        >
                          <Text style={styles.billPayActionBtnText}>{isPaying ? 'Paying...' : 'Pay'}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                })}
              </ScrollView>

              <View style={styles.balanceSummaryWidget}>
                <Text style={styles.balanceSummaryWidgetLabel}>YOUR CURRENT SPENDABLE BALANCE</Text>
                <Text style={styles.balanceSummaryWidgetValue}>
                  GHS {spendableCash.toLocaleString(undefined, {minimumFractionDigits: 2})}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* 3. STATEMENT HISTORY DRAWER */}
      <Modal
        visible={activeDrawer === 'statement'}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setActiveDrawer('none')}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity 
            style={styles.modalDismissOverlay} 
            activeOpacity={1} 
            onPress={() => setActiveDrawer('none')} 
          />
          <View style={styles.drawerPanel}>
            <View style={styles.drawerHandle} />
            
            <View style={styles.drawerHeader}>
              <View>
                <Text style={styles.drawerTitle}>Account Statement</Text>
                <Text style={styles.drawerSubheading}>Review all transaction details and histories</Text>
              </View>
              <TouchableOpacity onPress={() => setActiveDrawer('none')}>
                <Feather name="x" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Search Input bar */}
            <View style={styles.searchBarWrapper}>
              <Feather name="search" size={18} color="#94A3B8" style={styles.searchIcon} />
              <TextInput
                placeholder="Search payments, salaries, utility transfers..."
                placeholderTextColor="#94A3B8"
                style={styles.searchTextInput}
                value={statementSearch}
                onChangeText={setStatementSearch}
              />
            </View>

            {/* Category horizontal badges */}
            <View style={styles.statementCategoryRow}>
              {['All', 'Salary', 'Transfer', 'Bill'].map((cat) => {
                const isActive = statementCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setStatementCategory(cat)}
                    style={[styles.categoryBadgeBtn, isActive && styles.categoryBadgeBtnActive]}
                  >
                    <Text style={[styles.categoryBadgeText, isActive && styles.categoryBadgeTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={[styles.drawerContent, {flex: 1}]}>
              <ScrollView showsVerticalScrollIndicator={false} style={{maxHeight: SCREEN_HEIGHT * 0.32}}>
                {filteredTx.length === 0 ? (
                  <View style={styles.emptySearchContainer}>
                    <Text style={styles.emptySearchText}>No matching transfers or deposits found.</Text>
                  </View>
                ) : (
                  filteredTx.map((tx) => (
                    <View key={tx.id} style={styles.txRowItem}>
                      <View style={[styles.txIconWrapper, {backgroundColor: tx.isDebit ? '#FEECEB' : '#E6F5F1'}]}>
                        <Feather 
                          name={tx.isDebit ? "arrow-up-right" : "arrow-down-left"} 
                          size={18} 
                          color={tx.isDebit ? "#EA594E" : "#0D7A5C"} 
                        />
                      </View>
                      <View style={{flex: 1, marginLeft: 12}}>
                        <Text style={styles.txItemTitle} numberOfLines={1}>{tx.title}</Text>
                        <Text style={styles.txItemSubtitle}>{tx.date} · {tx.category}</Text>
                      </View>
                      <Text style={[styles.txAmountText, {color: tx.isDebit ? '#EA594E' : '#0D7A5C'}]}>
                        {tx.isDebit ? '-' : '+'} GHS {tx.amount.toFixed(2)}
                      </Text>
                    </View>
                  ))
                )}
              </ScrollView>

              {/* PDF Download trigger at the bottom */}
              <View style={styles.pdfExportWrapper}>
                {exportSuccess ? (
                  <View style={styles.exportSuccessBanner}>
                    <Feather name="check-circle" size={18} color="#0D7A5C" />
                    <Text style={styles.exportSuccessBannerText}>Statement downloaded successfully!</Text>
                  </View>
                ) : (
                  <TouchableOpacity 
                    onPress={executePdfExport} 
                    disabled={isExporting}
                    style={styles.pdfExportBtn}
                    activeOpacity={0.8}
                  >
                    {isExporting ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <Feather name="download" size={16} color="#ffffff" style={{marginRight: 6}} />
                        <Text style={styles.pdfExportBtnText}>Download PDF Statement</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f4f6f8',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 20 : 20,
    paddingBottom: 40,
  },
  
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  greetingText: {
    fontSize: 14,
    color: '#64748B',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
  },
  userNameText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 4,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif-medium',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationBtn: {
    marginRight: 14,
    padding: 6,
  },
  bellWrapper: {
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: 1,
    right: 2,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
  avatarBtn: {
    padding: 2,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#0D7A5C',
  },

  // Spendable Cash Card
  spendableCard: {
    backgroundColor: '#0D7A5C',
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#0D7A5C',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  spendableCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  spendableLabel: {
    color: '#E6F5F0',
    opacity: 0.85,
    fontSize: 13,
  },
  cashAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 8,
  },
  currencySymbol: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
  },
  cashAmountMain: {
    color: '#ffffff',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  cashAmountSub: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '600',
  },
  contactlessBtn: {
    padding: 4,
  },
  contactlessIcon: {
    transform: [{ rotate: '90deg' }],
  },
  sortedBillsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0A624A',
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  sortedBillsPillInactive: {
    backgroundColor: '#D97706',
  },
  pillCheckIcon: {
    marginRight: 6,
  },
  pillText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '500',
  },

  // Locked Safe Wallet Card
  lockedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  lockedIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#E6F5F0',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginRight: 14,
  },
  safeLatch: {
    position: 'absolute',
    width: 14,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#0D7A5C',
    bottom: 16,
  },
  lockedDetails: {
    flex: 1,
  },
  lockedLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  lockedAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0D7A5C',
  },

  // Quick Action Grid (Horizontal Cards)
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  actionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    width: (SCREEN_WIDTH - 52) / 3, 
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  actionIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  sendIconRotate: {
    transform: [{ rotate: '45deg' }, { translateX: 2 }, { translateY: -2 }],
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },

  // Salary Progress Card
  salaryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  salaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  salaryIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E6F5F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  salaryTextContainer: {
    flex: 1,
  },
  salaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  salarySubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  progressBarBg: {
    height: 10,
    backgroundColor: '#F1F5F9',
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#0D7A5C',
    borderRadius: 5,
  },

  // Your Bills Header
  billsSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  billsSectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D7A5C',
    marginRight: 4,
  },

  // Faded Placeholder
  fadedPlaceholder: {
    position: 'relative',
    height: 80,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    overflow: 'hidden',
  },
  placeholderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  placeholderIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#69bf9f',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  placeholderLines: {
    flex: 1,
  },
  placeholderLine: {
    height: 12,
    backgroundColor: '#E2E8F0',
    borderRadius: 6,
  },
  placeholderAmount: {
    width: 60,
    height: 16,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
  },
  placeholderFadeOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '100%',
    backgroundColor: 'rgba(244, 246, 248, 0.85)', 
  },

  // Modal / Drawers Portal styling
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalDismissOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
  drawerPanel: {
    backgroundColor: '#f8fafc',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    maxHeight: '90%',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  drawerHandle: {
    width: 48,
    height: 5,
    backgroundColor: '#CBD5E1',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 16,
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 14,
    marginBottom: 16,
  },
  drawerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  drawerSubheading: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  drawerContent: {
    paddingVertical: 4,
  },
  drawerSectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 1.2,
    marginBottom: 10,
  },

  // Send Money Specific styles
  contactsScroll: {
    marginBottom: 16,
  },
  contactPillBtn: {
    width: 80,
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    marginRight: 10,
  },
  contactPillBtnActive: {
    borderColor: '#0D7A5C',
    backgroundColor: '#E6F5F0',
  },
  contactAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  contactInitials: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  contactName: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
    width: '100%',
  },
  inputDisplayCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  inputDisplayLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 6,
  },
  inputAmountContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  inputGhsSymbol: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0D7A5C',
    marginRight: 4,
  },
  inputAmountValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#0D7A5C',
  },
  inputAmountDecimals: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0D7A5C',
  },
  sendRecipientConfirm: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 8,
  },
  errorText: {
    fontSize: 11,
    color: '#EF4444',
    fontWeight: '600',
    marginTop: 6,
  },

  // Keypad
  keypadContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 20,
    maxWidth: 320,
    alignSelf: 'center',
  },
  keypadKey: {
    width: '30%',
    margin: '1.5%',
    height: 44,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  keypadKeyText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#334155',
  },
  keypadClearText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },

  // Primary Buttons
  primarySubmitBtn: {
    backgroundColor: '#0D7A5C',
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0D7A5C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  primarySubmitBtnDisabled: {
    backgroundColor: '#CBD5E1',
    shadowOpacity: 0,
    elevation: 0,
  },
  primarySubmitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },

  // Success & Processing layouts
  statusViewContainer: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusViewTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 16,
    textAlign: 'center',
  },
  statusViewSubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 20,
    lineHeight: 18,
  },
  statusSuccessCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E6F5F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  refNumberText: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: '#94A3B8',
    marginTop: 12,
  },

  // Bills List specific
  billErrorText: {
    backgroundColor: '#FEECEB',
    borderWidth: 1,
    borderColor: '#FECACA',
    color: '#DC2626',
    padding: 12,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
  },
  billItemRow: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  billItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  paidBadge: {
    backgroundColor: '#E6F5F0',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 10,
    marginLeft: 8,
  },
  paidBadgeText: {
    color: '#0D7A5C',
    fontSize: 10,
    fontWeight: '700',
  },
  billItemDetail: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
  billCheckOkCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E6F5F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  billPayActionBtn: {
    backgroundColor: '#0F172A',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  billPayActionBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  balanceSummaryWidget: {
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 14,
    marginTop: 14,
    alignItems: 'center',
  },
  balanceSummaryWidgetLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 1,
  },
  balanceSummaryWidgetValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 4,
  },

  // Account Statement Specific Styling
  searchBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchTextInput: {
    flex: 1,
    fontSize: 13,
    color: '#334155',
    padding: 0,
  },
  statementCategoryRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  categoryBadgeBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    marginRight: 8,
  },
  categoryBadgeBtnActive: {
    backgroundColor: '#0D7A5C',
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  categoryBadgeTextActive: {
    color: '#ffffff',
  },
  emptySearchContainer: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptySearchText: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
  },
  txRowItem: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  txIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txItemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  txItemSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  txAmountText: {
    fontSize: 13,
    fontWeight: '700',
  },
  pdfExportWrapper: {
    marginTop: 16,
  },
  pdfExportBtn: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pdfExportBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  exportSuccessBanner: {
    backgroundColor: '#E6F5F0',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  exportSuccessBannerText: {
    color: '#0D7A5C',
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 6,
  }
});
