import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { COLORS } from '../constants/theme';
import { useAppDatabase } from '../context/DatabaseContext';
import { formatMWK, formatShortDate } from '../utils/format';
import EditTransactionModal from '../components/EditTransactionModal';
import { Transaction } from '../types';

type FilterType = 'ALL' | 'IN' | 'OUT';
type DateRangeFilter = 'ALL' | 'TODAY' | 'WEEK' | 'MONTH';

export default function TransactionsHistoryScreen() {
  const { recentTransactions, editTransaction, removeTransaction } = useAppDatabase();
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const filteredTransactions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfWeek = startOfToday - now.getDay() * 86400000;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    return recentTransactions.filter((tx) => {
      if (filter !== 'ALL' && tx.type !== filter) return false;
      if (dateFilter !== 'ALL') {
        const txTime = new Date(tx.created_at).getTime();
        if (dateFilter === 'TODAY' && txTime < startOfToday) return false;
        if (dateFilter === 'WEEK' && txTime < startOfWeek) return false;
        if (dateFilter === 'MONTH' && txTime < startOfMonth) return false;
      }
      if (!query) return true;
      return (
        tx.category.toLowerCase().includes(query) ||
        (tx.note && tx.note.toLowerCase().includes(query))
      );
    });
  }, [recentTransactions, filter, dateFilter, searchQuery]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transaction History</Text>
        <View style={{ width: 38 }} />
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search category or note..."
          placeholderTextColor={COLORS.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {(['ALL', 'IN', 'OUT'] as FilterType[]).map((item) => {
          const active = filter === item;
          const label = item === 'ALL' ? 'All' : item === 'IN' ? 'Money In' : 'Money Out';
          return (
            <TouchableOpacity
              key={item}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setFilter(item)}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Date Range Filters */}
      <View style={[styles.filterRow, { paddingTop: 0 }]}>
        {([
          { key: 'ALL', label: 'All Time' },
          { key: 'TODAY', label: 'Today' },
          { key: 'WEEK', label: 'This Week' },
          { key: 'MONTH', label: 'This Month' },
        ] as { key: DateRangeFilter; label: string }[]).map((item) => {
          const active = dateFilter === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setDateFilter(item.key)}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* List */}
      <FlatList
        data={filteredTransactions}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={44} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No transactions found</Text>
            <Text style={styles.emptySub}>Try adjusting your search or filter.</Text>
            {(filter !== 'ALL' || dateFilter !== 'ALL' || searchQuery.trim() !== '') && (
              <TouchableOpacity
                style={[styles.filterChip, styles.filterChipActive, { marginTop: 8 }]}
                onPress={() => {
                  setFilter('ALL');
                  setDateFilter('ALL');
                  setSearchQuery('');
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.filterChipTextActive}>Clear Filters</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const isCashIn = item.type === 'IN';
          return (
            <TouchableOpacity
              style={styles.txRow}
              activeOpacity={0.7}
              onPress={() => setSelectedTx(item)}
            >
              <View
                style={[
                  styles.txIconWrap,
                  { backgroundColor: isCashIn ? COLORS.cashInBg : COLORS.cashOutBg },
                ]}
              >
                <Ionicons
                  name={isCashIn ? 'arrow-down' : 'arrow-up'}
                  size={16}
                  color={isCashIn ? COLORS.cashIn : COLORS.cashOut}
                />
              </View>

              <View style={styles.txDetails}>
                <Text style={styles.txCategory}>{item.category}</Text>
                {item.note ? (
                  <Text style={styles.txNote} numberOfLines={2}>
                    {item.note}
                  </Text>
                ) : null}
                <Text style={styles.txTime}>{formatShortDate(item.created_at)}</Text>
              </View>

              <View style={styles.amountTrailing}>
                <Text
                  style={[
                    styles.txAmount,
                    { color: isCashIn ? COLORS.cashIn : COLORS.cashOut },
                  ]}
                >
                  {isCashIn ? '+' : '-'}
                  {formatMWK(item.amount)}
                </Text>
                <Ionicons name="ellipsis-vertical" size={14} color={COLORS.textMuted} />
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <EditTransactionModal
        visible={selectedTx !== null}
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
        onSave={editTransaction}
        onDelete={removeTransaction}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.bgSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: COLORS.bgSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#0B0F19',
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgSecondary,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  txIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  txDetails: {
    flex: 1,
    marginRight: 8,
  },
  txCategory: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  txNote: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  txTime: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  amountTrailing: {
    alignItems: 'flex-end',
    gap: 2,
  },
  txAmount: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
});
