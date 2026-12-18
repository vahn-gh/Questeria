import {
  Pressable,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native'
import { StyleSheet } from 'react-native-unistyles'

import { CommonStyles } from 'shared/theme/commonStyles'

import { Typography } from './Typography'

export interface LabelInputProps
  extends Omit<TextInputProps, 'value' | 'onChange' | 'editable' | 'style'> {
  value?: string
  label?: string
  error?: string
  onClear?: () => void
  onChange?: (value: string) => void
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}

export const LabelInput = ({
  value,
  label,
  error,
  onClear,
  onChange,
  onChangeText,
  disabled,
  readOnly,
  style,
  accessibilityLabel,
  ...props
}: LabelInputProps) => (
  <View style={[CommonStyles.gap4, style]}>
    {label && <Typography type="p1">{label}</Typography>}

    <View style={[ss.control, error && ss.invalid]}>
      <TextInput
        {...props}
        accessibilityLabel={accessibilityLabel ?? label}
        editable={!disabled && !readOnly}
        value={value}
        onChangeText={onChange ?? onChangeText}
        style={ss.input}
      />
      {onClear && value && !disabled && !readOnly ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label ? `Clear ${label}` : 'Clear input'}
          onPress={onClear}
          style={CommonStyles.p12}
        >
          <Typography type="p2">Clear</Typography>
        </Pressable>
      ) : null}
    </View>

    {error ? (
      <Typography type="p2" color="Quaternary" accessibilityLiveRegion="polite">
        {error}
      </Typography>
    ) : null}
  </View>
)

const ss = StyleSheet.create(theme => ({
  control: CommonStyles.merge([
    CommonStyles.rowCenter,
    {
      borderColor: theme.colors.Outline,
      borderWidth: 1,
      borderRadius: 6,
    },
  ]),
  input: CommonStyles.merge([
    CommonStyles.flex1,
    CommonStyles.p12,
    {
      color: theme.colors.Primary,
      fontSize: 16,
    },
  ]),
  invalid: {
    borderColor: theme.colors.Quaternary,
  },
}))
