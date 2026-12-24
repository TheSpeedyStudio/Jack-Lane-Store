import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { supabase } from './src/lib/supabase';

const GREEN = '#176B45';
const PALE = '#F2F7F2';

function money(pence) {
  return (Number(pence || 0) / 100).toLocaleString('en-GB', {
    style: 'currency',
    currency: 'GBP'
  });
}

export default function App() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [basket, setBasket] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showBasket, setShowBasket] = useState(false);

  useEffect(() => {
    loadCatalogue();
  }, []);

  async function loadCatalogue() {
    if (!supabase) {
      setError('Add your Supabase publishable key to the app environment to load the live catalogue.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');
    const [categoryResult, productResult] = await Promise.all([
      supabase.from('categories').select('id, name').eq('is_active', true).order('sort_order'),
      supabase.from('products').select('id, category_id, name, description, price_pence, image_url, is_available').eq('is_available', true).order('name')
    ]);

    if (categoryResult.error || productResult.error) {
      setError(categoryResult.error?.message || productResult.error?.message || 'Could not load the catalogue.');
    } else {
      setCategories(categoryResult.data || []);
      setProducts(productResult.data || []);
    }
    setLoading(false);
  }

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter(product => {
      const matchesCategory = selectedCategory === 'All' || product.category_id === selectedCategory;
      const matchesSearch = !term || product.name.toLowerCase().includes(term) ||
        (product.description || '').toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, search]);

  const basketItems = products.filter(product => basket[product.id] > 0);
  const basketCount = Object.values(basket).reduce((sum, qty) => sum + qty, 0);
  const basketTotal = basketItems.reduce((sum, product) => sum + product.price_pence * basket[product.id], 0);

  function changeQuantity(product, amount) {
    setBasket(current => {
      const next = { ...current };
      const quantity = (next[product.id] || 0) + amount;
      if (quantity <= 0) delete next[product.id];
      else next[product.id] = quantity;
      return next;
    });
  }

  function ProductCard({ item }) {
    return (
      <View style={styles.productCard}>
        <View style={styles.productIcon}><Text style={styles.productEmoji}>🛍️</Text></View>
        <Text style={styles.productName}>{item.name}</Text>
        {!!item.description && <Text style={styles.productDescription} numberOfLines={2}>{item.description}</Text>}
        <View style={styles.productBottom}>
          <Text style={styles.price}>{money(item.price_pence)}</Text>
          {basket[item.id] ? (
            <View style={styles.quantityControl}>
              <TouchableOpacity onPress={() => changeQuantity(item, -1)} style={styles.quantityButton}><Text style={styles.quantityText}>−</Text></TouchableOpacity>
              <Text style={styles.quantityNumber}>{basket[item.id]}</Text>
              <TouchableOpacity onPress={() => changeQuantity(item, 1)} style={styles.quantityButton}><Text style={styles.quantityText}>+</Text></TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.addButton} onPress={() => changeQuantity(item, 1)}><Text style={styles.addButtonText}>Add +</Text></TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ExpoStatusBar style="dark" />
      <StatusBar barStyle="dark-content" backgroundColor={PALE} />
      <View style={styles.header}>
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>JL</Text></View>
        <View style={styles.brandText}>
          <Text style={styles.brandName}>Jack Lane</Text>
          <Text style={styles.brandSub}>CONVENIENCE STORE</Text>
        </View>
        <TouchableOpacity style={styles.basketButton} onPress={() => setShowBasket(!showBasket)}>
          <Text style={styles.basketIcon}>🛒</Text>
          {basketCount > 0 && <View style={styles.basketBadge}><Text style={styles.basketBadgeText}>{basketCount}</Text></View>}
        </TouchableOpacity>
      </View>

      {showBasket ? (
        <View style={styles.content}>
          <TouchableOpacity onPress={() => setShowBasket(false)}><Text style={styles.backLink}>‹ Back to shop</Text></TouchableOpacity>
          <Text style={styles.sectionTitle}>Your basket</Text>
          {basketItems.length === 0 ? <Text style={styles.emptyText}>Your basket is empty. Add something from the shop.</Text> :
            <FlatList
              data={basketItems}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <View style={styles.basketRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.productName}>{item.name}</Text>
                    <Text style={styles.productDescription}>{money(item.price_pence)} each</Text>
                  </View>
                  <View style={styles.quantityControl}>
                    <TouchableOpacity onPress={() => changeQuantity(item, -1)} style={styles.quantityButton}><Text style={styles.quantityText}>−</Text></TouchableOpacity>
                    <Text style={styles.quantityNumber}>{basket[item.id]}</Text>
                    <TouchableOpacity onPress={() => changeQuantity(item, 1)} style={styles.quantityButton}><Text style={styles.quantityText}>+</Text></TouchableOpacity>
                  </View>
                </View>
              )}
            />
          }
          <View style={styles.totalRow}><Text style={styles.totalLabel}>Total</Text><Text style={styles.totalPrice}>{money(basketTotal)}</Text></View>
          <Text style={styles.notice}>Checkout will be added after the catalogue and store settings are ready.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>YOUR LOCAL STORE</Text>
            <Text style={styles.heroTitle}>Everyday essentials,{"\n"}right around the corner.</Text>
            <Text style={styles.heroSubtitle}>Browse the store catalogue and build your basket.</Text>
          </View>

          <Text style={styles.sectionTitle}>Find something</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search products..."
            placeholderTextColor="#87948B"
            style={styles.search}
            returnKeyType="search"
          />

          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionTitle}>Shop by category</Text>
            <TouchableOpacity onPress={loadCatalogue}><Text style={styles.refresh}>Refresh</Text></TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryList}>
            <TouchableOpacity onPress={() => setSelectedCategory('All')} style={[styles.categoryChip, selectedCategory === 'All' && styles.categoryActive]}>
              <Text style={[styles.categoryText, selectedCategory === 'All' && styles.categoryTextActive]}>All</Text>
            </TouchableOpacity>
            {categories.map(category => (
              <TouchableOpacity key={category.id} onPress={() => setSelectedCategory(category.id)} style={[styles.categoryChip, selectedCategory === category.id && styles.categoryActive]}>
                <Text style={[styles.categoryText, selectedCategory === category.id && styles.categoryTextActive]}>{category.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionTitle}>Popular in store</Text>
            <Text style={styles.resultCount}>{visibleProducts.length} items</Text>
          </View>

          {loading ? <ActivityIndicator size="large" color={GREEN} style={{ marginTop: 28 }} /> :
            error ? (
              <View style={styles.messageCard}>
                <Text style={styles.messageTitle}>Catalogue setup</Text>
                <Text style={styles.messageText}>{error}</Text>
              </View>
            ) : visibleProducts.length === 0 ? (
              <View style={styles.messageCard}>
                <Text style={styles.messageTitle}>Your catalogue is ready for products</Text>
                <Text style={styles.messageText}>Products added to your Supabase catalogue will appear here.</Text>
              </View>
            ) : (
              <View style={styles.productGrid}>
                {visibleProducts.map(item => <ProductCard key={item.id} item={item} />)}
              </View>
            )}
          <Text style={styles.footer}>Jack Lane Convenience Store · Local shopping made simple</Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: PALE },
  header: { paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E7EEE7' },
  brandMark: { width: 42, height: 42, borderRadius: 13, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  brandText: { marginLeft: 11, flex: 1 },
  brandName: { fontSize: 17, fontWeight: '800', color: '#183B2B', letterSpacing: -0.3 },
  brandSub: { fontSize: 9, fontWeight: '800', color: GREEN, letterSpacing: 1.5, marginTop: 2 },
  basketButton: { width: 44, height: 44, borderRadius: 14, backgroundColor: PALE, alignItems: 'center', justifyContent: 'center' },
  basketIcon: { fontSize: 19 },
  basketBadge: { position: 'absolute', top: -3, right: -3, minWidth: 19, height: 19, borderRadius: 10, backgroundColor: '#E58A36', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  basketBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  content: { padding: 20, paddingBottom: 42 },
  hero: { backgroundColor: '#E4F0E5', borderRadius: 22, padding: 22, marginBottom: 25, marginTop: 5 },
  eyebrow: { color: GREEN, fontSize: 10, fontWeight: '900', letterSpacing: 1.7, marginBottom: 10 },
  heroTitle: { color: '#163D2B', fontSize: 27, lineHeight: 33, fontWeight: '900', letterSpacing: -0.8 },
  heroSubtitle: { color: '#557061', fontSize: 13, lineHeight: 19, marginTop: 10 },
  sectionTitle: { color: '#1B3427', fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  search: { backgroundColor: '#FFFFFF', borderRadius: 14, height: 51, paddingHorizontal: 16, marginTop: 12, marginBottom: 24, borderWidth: 1, borderColor: '#E3EBE3', color: '#1B3427', fontSize: 14 },
  sectionHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  refresh: { color: GREEN, fontWeight: '700', fontSize: 12 },
  categoryList: { gap: 8, paddingBottom: 24 },
  categoryChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E3EBE3' },
  categoryActive: { backgroundColor: GREEN, borderColor: GREEN },
  categoryText: { color: '#52665A', fontSize: 12, fontWeight: '700' },
  categoryTextActive: { color: '#FFFFFF' },
  resultCount: { color: '#829087', fontSize: 12 },
  productGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  productCard: { width: '48%', minHeight: 185, backgroundColor: '#FFFFFF', borderRadius: 17, padding: 13, borderWidth: 1, borderColor: '#E8EEE8' },
  productIcon: { height: 68, backgroundColor: '#F2F7F2', borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 11 },
  productEmoji: { fontSize: 29 },
  productName: { color: '#20382B', fontWeight: '800', fontSize: 13 },
  productDescription: { color: '#839087', fontSize: 10, lineHeight: 15, marginTop: 4 },
  productBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 13 },
  price: { color: GREEN, fontWeight: '900', fontSize: 14 },
  addButton: { backgroundColor: '#E7F1E8', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7 },
  addButtonText: { color: GREEN, fontSize: 11, fontWeight: '800' },
  quantityControl: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F1F6F1', borderRadius: 9 },
  quantityButton: { width: 27, height: 29, alignItems: 'center', justifyContent: 'center' },
  quantityText: { color: GREEN, fontWeight: '900', fontSize: 17 },
  quantityNumber: { color: '#20382B', fontWeight: '800', minWidth: 17, textAlign: 'center', fontSize: 12 },
  messageCard: { backgroundColor: '#FFFFFF', padding: 19, borderRadius: 16, borderWidth: 1, borderColor: '#E5ECE5', marginTop: 4 },
  messageTitle: { color: '#1B3427', fontSize: 15, fontWeight: '800', marginBottom: 7 },
  messageText: { color: '#68796E', fontSize: 12, lineHeight: 19 },
  footer: { textAlign: 'center', color: '#98A39B', fontSize: 10, marginTop: 30 },
  backLink: { color: GREEN, fontWeight: '700', marginBottom: 20, fontSize: 13 },
  emptyText: { color: '#718076', marginTop: 20, lineHeight: 21 },
  basketRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#E5ECE5' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 25, paddingVertical: 15 },
  totalLabel: { color: '#20382B', fontSize: 16, fontWeight: '800' },
  totalPrice: { color: GREEN, fontSize: 19, fontWeight: '900' },
  notice: { color: '#7C8A80', fontSize: 11, lineHeight: 17, marginTop: 10 }
});
