import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ImageBackground, Alert, ActivityIndicator } from 'react-native';
import { Search, MapPin, Fuel, ChevronRight, Navigation, Map as MapIcon, Globe } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import Attribution from '@/components/Attribution';
import Config from '@/constants/Config';
import { Favorites, fetchPrices, reachedPrice } from '@/utils/Favorites';

interface Station {
  id: string;
  name: string;
  brand: string;
  street: string;
  place: string;
  lat: number;
  lng: number;
  dist: number;
  price: number | null;
  isOpen: boolean;
}

export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const [zipCode, setZipCode] = useState('');
  const [fuelType, setFuelType] = useState('diesel');
  const [loading, setLoading] = useState(false);
  const [nearbyStations, setNearbyStations] = useState<Station[]>([]);
  const [fetchingNearby, setFetchingNearby] = useState(false);
  const [radius, setRadius] = useState(5);

  const cycleLanguage = () => {
    const langs = ['de', 'en', 'tr'];
    const currentIndex = langs.indexOf(i18n.language.split('-')[0]);
    const nextIndex = (currentIndex + 1) % langs.length;
    i18n.changeLanguage(langs[nextIndex]);
  };

  const getFlagStyle = () => {
    const lang = i18n.language.split('-')[0];
    switch (lang) {
      case 'de':
        return { 
          bg: 'bg-black/20', 
          border: 'border-white/10', 
          emoji: '🇩🇪' 
        };
      case 'en':
        return { 
          bg: 'bg-black/20', 
          border: 'border-white/10', 
          emoji: '🇬🇧' 
        };
      case 'tr':
        return { 
          bg: 'bg-black/20', 
          border: 'border-white/10', 
          emoji: '🇹🇷' 
        };
      default:
        return { 
          bg: 'bg-black/20', 
          border: 'border-white/10', 
          emoji: '🌐' 
        };
    }
  };

  const changeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
  };

  const fuelTypes = [
    { id: 'diesel', label: t('common.diesel', { defaultValue: 'Diesel' }) },
    { id: 'e10', label: t('fuel_types.e10', { defaultValue: 'Super E10' }) },
    { id: 'e5', label: t('fuel_types.e5', { defaultValue: 'Super E5' }) },
  ];

  useEffect(() => {
    // Request permission on mount and re-fetch if fuelType changes
    initLocation();
  }, [fuelType, radius]);

  // Checked only when the app opens: TankerKoenig does not allow background polling.
  useEffect(() => {
    const checkTargets = async () => {
      const targeted = (await Favorites.getAll()).filter((f) => f.target);
      if (targeted.length === 0) return;
      const prices = await fetchPrices(targeted.map((f) => f.id));
      const lines = targeted.flatMap((f) => {
        const price = reachedPrice(f, prices[f.id]);
        return price ? [`${f.name}: ${t(`target.fuels.${f.target!.fuel}`)} ${price.toFixed(3)}€`] : [];
      });
      if (lines.length > 0) Alert.alert(t('target.reached'), lines.join('\n'));
    };
    checkTargets().catch((error) => console.error('Target check failed:', error));
  }, []);

  const initLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        fetchNearbyStations();
      }
    } catch (error) {
      console.error('Init location error:', error);
    }
  };

  const fetchNearbyStations = async () => {
    try {
      setFetchingNearby(true);
      const location = await Location.getCurrentPositionAsync({});
      const response = await axios.get(`${Config.API_BASE_URL}/stations`, {
        params: {
          lat: location.coords.latitude,
          lng: location.coords.longitude,
          type: fuelType,
          rad: radius
        }
      });
      if (response.data.ok) {
        setNearbyStations(response.data.stations);
      }
    } catch (error) {
      console.error('Fetch nearby error:', error);
    } finally {
      setFetchingNearby(false);
    }
  };

  const handleSearch = () => {
    // Navigate to results
    router.push({
        pathname: '/(tabs)/two', 
        params: { zipCode, fuelType, rad: radius.toString() }
    });
  };

  const handleCurrentLocation = async () => {
    try {
      setLoading(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      
       if (status !== 'granted') {
        Alert.alert(t('common.permission_denied'), t('common.permission_denied_desc'));
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      
      router.push({
        pathname: '/(tabs)/two',
        params: {
          lat: location.coords.latitude.toString(),
          lng: location.coords.longitude.toString(),
          fuelType,
          rad: radius.toString()
        }
      });
    } catch (error) {
      console.error('Location error:', error);
      Alert.alert(t('common.location_error'), t('common.location_error_desc'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-gray-950">
      <ImageBackground 
        source={{ uri: 'https://images.unsplash.com/photo-1542224566-6e85f2e6772f?q=80&w=1000&auto=format&fit=crop' }}
        className="flex-1"
        resizeMode="cover"
      >
        <ScrollView className="flex-1 bg-black/40 px-6 pt-20">
          <View className="flex-row justify-between items-start mb-2">
            <View>
              <Text className="text-4xl font-bold text-white leading-tight">{t('home.title')}</Text>
              <Text className="text-lg text-gray-300">{t('home.subtitle')}</Text>
            </View>
            <TouchableOpacity 
              onPress={cycleLanguage}
              className={`${getFlagStyle().bg} p-2 rounded-2xl border border-white/10 shadow-lg backdrop-blur-md items-center justify-center w-12 h-12`}
            >
              <Text className="text-2xl">{getFlagStyle().emoji}</Text>
            </TouchableOpacity>
          </View>

          <View className="h-4" />

          {/* Using style instead of className for BlurView to avoid cssInterop complexity for now */}
          <BlurView intensity={30} tint="dark" style={{ borderRadius: 24, padding: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
            <View className="mb-6">
              <Text className="text-sm font-semibold text-gray-400 mb-2 uppercase">{t('home.location_placeholder')}</Text>
              <View className="flex-row items-center bg-white/10 rounded-2xl px-4 py-3 border border-white/5">
                <MapPin size={20} color="#9ca3af" />
                <TextInput
                  placeholder={t('home.location_placeholder')}
                  placeholderTextColor="#6b7280"
                  className="flex-1 ml-3 text-white text-base"
                  value={zipCode}
                  onChangeText={setZipCode}
                />
              </View>
            </View>

            <View className="mb-8">
              <View className="flex-row justify-between items-end mb-3">
                <Text className="text-sm font-semibold text-gray-400 uppercase">{t('home.fuel_type')}</Text>
              </View>
              <View className="flex-row flex-wrap gap-2">
                {fuelTypes.map((type) => (
                  <TouchableOpacity
                    key={type.id}
                    onPress={() => setFuelType(type.id)}
                    style={{ width: '31%' }}
                    className={`py-3 items-center rounded-2xl border ${
                      fuelType === type.id 
                        ? 'bg-blue-600 border-blue-500' 
                        : 'bg-white/5 border-white/5'
                    }`}
                  >
                    <Text className={`font-medium ${
                      fuelType === type.id ? 'text-white' : 'text-gray-400'
                    }`}>
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View className="mb-8">
              <Text className="text-sm font-semibold text-gray-400 mb-3 uppercase">{t('home.search_radius')}</Text>
              <View className="flex-row gap-2">
                {[5, 10, 15, 25].map((r) => (
                  <TouchableOpacity
                    key={r}
                    onPress={() => setRadius(r)}
                    className={`flex-1 py-3 items-center rounded-2xl border ${
                      radius === r 
                        ? 'bg-blue-600 border-blue-500' 
                        : 'bg-white/5 border-white/5'
                    }`}
                  >
                    <Text className={`font-bold ${
                      radius === r ? 'text-white' : 'text-gray-400'
                    }`}>
                      {r} {t('common.km')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity 
              onPress={handleSearch}
              disabled={loading}
              className={`bg-blue-600 py-4 rounded-2xl flex-row justify-center items-center shadow-lg shadow-blue-500/50 ${loading ? 'opacity-50' : ''}`}
            >
              <Search size={22} color="white" />
              <Text className="text-white font-bold text-lg ml-2">{loading ? t('common.loading') : t('home.find_prices')}</Text>
            </TouchableOpacity>
          </BlurView>

          <View className="mt-10 mb-20">
            <View className="flex-row justify-between items-center mb-4">
              <View className="flex-row items-center">
                <Text className="text-xl font-bold text-white">{t('home.nearby_stations')}</Text>
                <View className="ml-3 bg-blue-500/20 px-2 py-0.5 rounded-md">
                   <Text className="text-blue-400 text-xs font-bold">{nearbyStations.length}</Text>
                </View>
              </View>
              <TouchableOpacity onPress={handleCurrentLocation}>
                <Text className="text-blue-400 font-semibold">{t('home.view_all')}</Text>
              </TouchableOpacity>
            </View>

            {fetchingNearby ? (
              <ActivityIndicator color="#3b82f6" style={{ marginTop: 20 }} />
            ) : nearbyStations.length > 0 ? (
              nearbyStations.map((station) => (
                <TouchableOpacity 
                  key={station.id}
                  className="flex-row items-center bg-black/50 rounded-2xl p-4 border border-white/10 mb-3"
                  onPress={() => router.push(`/station/${station.id}`)}
                >
                  <View className="bg-blue-500/20 p-3 rounded-xl">
                    <Navigation size={22} color="#3b82f6" />
                  </View>
                  <View className="flex-1 ml-4">
                    <Text className="text-white font-semibold text-base" numberOfLines={1}>{station.name}</Text>
                    <Text className="text-gray-300 text-sm">{station.dist.toFixed(1)} km • {station.brand || t('common.independent')}</Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-blue-400 font-bold text-lg">{station.price ? `${station.price.toFixed(3)}€` : '---'}</Text>
                  </View>
                  <ChevronRight size={18} color="#9ca3af" className="ml-2" />
                </TouchableOpacity>
              ))
            ) : (
              <TouchableOpacity 
                onPress={handleCurrentLocation}
                className="flex-row items-center bg-black/50 rounded-2xl p-4 border border-white/10 mb-4"
              >
                <View className="bg-blue-500/20 p-3 rounded-xl">
                  <Navigation size={22} color="#3b82f6" />
                </View>
                <View className="flex-1 ml-4">
                  <Text className="text-white font-semibold text-base">{t('home.current_location')}</Text>
                  <Text className="text-gray-300 text-sm">{t('home.show_closest')}</Text>
                </View>
                <ChevronRight size={20} color="#9ca3af" />
              </TouchableOpacity>
            )}
            <View className="mt-6" />
            <Attribution />
          </View>
        </ScrollView>
      </ImageBackground>
    </View>
  );
}
