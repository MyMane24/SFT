import React, { useState } from 'react';
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { COLORS } from '../constants/app';
import { useCreateLead } from '../hooks/useApi';

const createLeadSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  mobileNumber: z.string().regex(/^\d{10}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  city: z.string().optional(),
  budget: z.string().optional(),
  notes: z.string().optional(),
});

type CreateLeadFormData = z.infer<typeof createLeadSchema>;

const REQUIREMENT_TYPES = ['Purchase', 'Rental', 'Commercial'] as const;
const LEAD_TYPES = ['Buyer', 'Tenant', 'Owner'] as const;
const QUALITY_OPTIONS = ['Hot', 'Warm', 'Cold'] as const;
const SOURCE_CHANNELS = ['Website', 'Referral', 'Walk-in', 'JustDial', 'MagicBricks', '99acres', 'Social Media', 'Other'];

export default function CreateLeadScreen() {
  const router = useRouter();
  const createLead = useCreateLead();
  const [requirementType, setRequirementType] = useState<'Purchase' | 'Rental' | 'Commercial'>('Purchase');
  const [leadType, setLeadType] = useState<'Buyer' | 'Tenant' | 'Owner'>('Buyer');
  const [quality, setQuality] = useState<'Hot' | 'Warm' | 'Cold'>('Warm');
  const [sourceChannel, setSourceChannel] = useState('');

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateLeadFormData>({
    resolver: zodResolver(createLeadSchema),
    defaultValues: {
      name: '',
      mobileNumber: '',
      email: '',
      city: '',
      budget: '',
      notes: '',
    },
  });

  const onSubmit = async (data: CreateLeadFormData) => {
    try {
      await createLead.mutateAsync({
        name: data.name,
        mobileNumber: data.mobileNumber,
        email: data.email || undefined,
        city: data.city || undefined,
        budget: data.budget ? Number(data.budget) : undefined,
        requirementType,
        leadType,
        quality,
        sourceChannel: sourceChannel || undefined,
        notes: data.notes || undefined,
      });
      Alert.alert('Success', 'Lead created successfully', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Failed to create lead';
      Alert.alert('Error', msg);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.white }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ padding: 24, flex: 1 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: COLORS.gray900, marginBottom: 20 }}>
              New Lead
            </Text>

            <Controller
              control={control}
              name="name"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Full Name"
                  placeholder="Enter lead name"
                  value={value}
                  onChangeText={onChange}
                  error={errors.name?.message}
                  leftIcon={<Feather name="user" size={16} color={COLORS.gray400} />}
                />
              )}
            />

            <Controller
              control={control}
              name="mobileNumber"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Mobile Number"
                  placeholder="10-digit mobile number"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={value}
                  onChangeText={onChange}
                  error={errors.mobileNumber?.message}
                  leftIcon={<Feather name="phone" size={16} color={COLORS.gray400} />}
                />
              )}
            />

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Email (Optional)"
                  placeholder="email@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={value}
                  onChangeText={onChange}
                  error={errors.email?.message}
                  leftIcon={<Feather name="mail" size={16} color={COLORS.gray400} />}
                />
              )}
            />

            <Controller
              control={control}
              name="city"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="City (Optional)"
                  placeholder="e.g. Bangalore"
                  value={value}
                  onChangeText={onChange}
                  leftIcon={<Feather name="map-pin" size={16} color={COLORS.gray400} />}
                />
              )}
            />

            <Controller
              control={control}
              name="budget"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Budget (Optional)"
                  placeholder="e.g. 8500000"
                  keyboardType="numeric"
                  value={value}
                  onChangeText={onChange}
                  leftIcon={<Feather name="credit-card" size={16} color={COLORS.gray400} />}
                />
              )}
            />

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.gray700, marginBottom: 8 }}>
                Requirement Type
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {REQUIREMENT_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type}
                    onPress={() => setRequirementType(type)}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: requirementType === type ? COLORS.primary : COLORS.gray100,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '600', color: requirementType === type ? '#fff' : COLORS.gray600 }}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.gray700, marginBottom: 8 }}>
                Lead Type
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {LEAD_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type}
                    onPress={() => setLeadType(type)}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: leadType === type ? COLORS.primary : COLORS.gray100,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '600', color: leadType === type ? '#fff' : COLORS.gray600 }}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.gray700, marginBottom: 8 }}>
                Quality
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {QUALITY_OPTIONS.map((q) => (
                  <TouchableOpacity
                    key={q}
                    onPress={() => setQuality(q)}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 8,
                      backgroundColor: quality === q ? COLORS.primary : COLORS.gray100,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '600', color: quality === q ? '#fff' : COLORS.gray600 }}>
                      {q}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={{ marginBottom: 16 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: COLORS.gray700, marginBottom: 8 }}>
                Source Channel
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {SOURCE_CHANNELS.map((src) => (
                  <TouchableOpacity
                    key={src}
                    onPress={() => setSourceChannel(sourceChannel === src ? '' : src)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 8,
                      backgroundColor: sourceChannel === src ? COLORS.accent : COLORS.gray100,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: sourceChannel === src ? '#fff' : COLORS.gray600 }}>
                      {src}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <Controller
              control={control}
              name="notes"
              render={({ field: { onChange, value } }) => (
                <Input
                  label="Notes (Optional)"
                  placeholder="Any additional notes..."
                  multiline
                  numberOfLines={3}
                  value={value}
                  onChangeText={onChange}
                />
              )}
            />

            <Button
              title="Create Lead"
              onPress={handleSubmit(onSubmit)}
              loading={createLead.isPending}
              icon={<Feather name="check" size={16} color="#ffffff" />}
            />

            <TouchableOpacity
              onPress={() => router.back()}
              style={{ alignItems: 'center', padding: 16, marginTop: 8 }}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: COLORS.gray500 }}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
