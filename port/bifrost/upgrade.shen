(target "sys.shen")

(insert-after bifrost-check-symbol-p symbol?)
(define bifrost-check-symbol-p
  -> (and (symbol? alpha) (not (symbol? true))))

(insert-after bifrost-check-put put)
(define bifrost-check-put
  -> (= (put bifrost-key bifrost-property 42) 42))

(insert-after bifrost-check-get get)
(define bifrost-check-get
  -> (= (get bifrost-key bifrost-property) 42))

(insert-after (call if) bifrost-check-get)
(if (and (bifrost-check-symbol-p) (and (bifrost-check-put) (bifrost-check-get)))
    (output "BIFROST-PASS ShenScript ~A~%" (version))
    (simple-error "ShenScript kernel contract failed"))
