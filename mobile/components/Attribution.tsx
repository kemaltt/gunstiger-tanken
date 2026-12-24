import { Linking, Text } from 'react-native';

/** The TankerKoenig licence (CC BY 4.0) requires this attribution. */
export default function Attribution() {
  return (
    <Text
      className="text-gray-500 text-xs text-center mb-10"
      onPress={() => Linking.openURL('https://www.tankerkoenig.de')}
    >
      Tankerkönig / MTS-K (CC BY 4.0)
    </Text>
  );
}
